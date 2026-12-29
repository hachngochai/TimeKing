package com.hachngochai.timeking;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.CancellationSignal;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import androidx.credentials.*;
import androidx.credentials.exceptions.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.*;
import com.google.firebase.auth.*;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

@CapacitorPlugin(name = "TimeKing")
public class TimeKingPlugin extends Plugin {
    private static final String CLIENT = "47982890126-knced4lku288qjnrjl9pukirlbg92f0r.apps.googleusercontent.com";
    private static final String BOARD = "https://timeking-api.kiostore.workers.dev/v1/board";
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private FirebaseAuth auth;

    @Override public void load() {
        auth = FirebaseAuth.getInstance();
    }
    @Override protected void handleOnDestroy() {
        io.shutdown();
    }

    @PluginMethod public void profile(PluginCall call) {
        FirebaseUser user = auth.getCurrentUser();
        JSObject data = new JSObject();
        if (user != null) {
            data.put("uid", user.getUid());
            data.put("email", user.getEmail());
            data.put("displayName", user.getDisplayName());
        }
        call.resolve(data);
    }

    @PluginMethod public void portal(PluginCall call) {
        String url=call.getString("url","");
        if(!url.equals("https://e.hust.edu.vn/dktc/") && !url.equals("https://qldt.hust.edu.vn/students")){
            call.reject("portal");return;
        }
        try{
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url))
                .addCategory(Intent.CATEGORY_BROWSABLE));
            call.resolve();
        }catch(Exception e){call.reject("portal");}
    }

    @PluginMethod public void login(PluginCall call) {
        Activity activity = getActivity();
        activity.runOnUiThread(() -> {
            GetGoogleIdOption option = new GetGoogleIdOption.Builder()
                .setServerClientId(CLIENT).setAutoSelectEnabled(false)
                .setFilterByAuthorizedAccounts(false).build();
            GetCredentialRequest request = new GetCredentialRequest.Builder().addCredentialOption(option).build();
            CredentialManager.create(activity).getCredentialAsync(activity, request, new CancellationSignal(),
                ContextCompat.getMainExecutor(activity), new CredentialManagerCallback<GetCredentialResponse,GetCredentialException>() {
                    @Override public void onResult(GetCredentialResponse response) {
                        try {
                            Credential credential = response.getCredential();
                            if (!(credential instanceof CustomCredential) ||
                                    !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                                call.reject("board-session");return;
                            }
                            GoogleIdTokenCredential result = GoogleIdTokenCredential.createFrom(credential.getData());
                            auth.signInWithCredential(GoogleAuthProvider.getCredential(result.getIdToken(), null))
                                .addOnSuccessListener(v -> profile(call))
                                .addOnFailureListener(e -> call.reject("android-login"));
                        } catch (Exception e) { call.reject("android-login"); }
                    }
                    @Override public void onError(GetCredentialException e) {
                        call.reject(e instanceof GetCredentialCancellationException ? "auth/popup-closed-by-user" : "android-login");
                    }
                });
        });
    }
    @PluginMethod public void logout(PluginCall call) {
        auth.signOut();
        CredentialManager.create(getContext()).clearCredentialStateAsync(new ClearCredentialStateRequest(),
            new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<Void,ClearCredentialException>() {
                @Override public void onResult(Void value) { call.resolve(); }
                @Override public void onError(ClearCredentialException e) { call.resolve(); }
            });
    }

    // The WebView never receives a Google or Firebase credential. Only the fixed board endpoint is reachable.
    private boolean matches(String uid) {
        FirebaseUser current = auth.getCurrentUser();
        return current != null && current.getUid().equals(uid);
    }

    @PluginMethod public void board(PluginCall call) {
        String uid = call.getString("uid");
        FirebaseUser user = auth.getCurrentUser();
        if (user == null || !user.getUid().equals(uid)) { call.reject("board-session");return; }
        user.getIdToken(false).addOnSuccessListener(result -> io.execute(() -> {
            HttpURLConnection conn = null;
            try {
                if (!matches(uid)) { call.reject("board-session");return; }
                Integer since = call.getInt("since");
                JSObject update = call.getObject("update");
                URL url = new URL(BOARD + (since != null && since > 0 && update == null ? "?since="+since : ""));
                conn = (HttpURLConnection) url.openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(12000);
                conn.setReadTimeout(18000);
                conn.setUseCaches(false);
                conn.setRequestProperty("Authorization", "Bearer "+result.getToken());
                if (update != null) {
                    conn.setRequestMethod("PUT");
                    conn.setRequestProperty("Content-Type","application/json; charset=utf-8");
                    conn.setDoOutput(true);
                    try (OutputStream out = conn.getOutputStream()) {
                        out.write(update.toString().getBytes(StandardCharsets.UTF_8));
                    }
                }
                boolean ok = conn.getResponseCode() == 200;
                StringBuilder data = new StringBuilder();
                try (Reader in = new InputStreamReader(ok ? conn.getInputStream() : conn.getErrorStream(), StandardCharsets.UTF_8)) {
                    char[] chunk = new char[8192];int n;
                    while ((n=in.read(chunk)) != -1) {
                        data.append(chunk,0,n);
                        if (data.length()>2100000) throw new IOException();
                    }
                }
                if (!matches(uid)) { call.reject("board-session");return; }
                JSObject doc = new JSObject(data.toString());
                if (ok) call.resolve(doc);
                else call.reject(doc.optString("error","board-unavailable"));
            } catch(Exception e) { call.reject("board-unavailable"); }
            finally { if (conn != null) conn.disconnect(); }
        })).addOnFailureListener(e -> call.reject("board-session"));
    }

    @PluginMethod public void recognize(PluginCall call) {
        io.execute(() -> {
            try {
                String encoded = call.getString("jpeg","");
                if (encoded.isEmpty() || encoded.length()>12000000) throw new IOException();
                byte[] bytes = Base64.decode(encoded,Base64.DEFAULT);
                BitmapFactory.Options bounds = new BitmapFactory.Options();
                bounds.inJustDecodeBounds=true;
                BitmapFactory.decodeByteArray(bytes,0,bytes.length,bounds);
                if (bounds.outWidth<=0 || bounds.outHeight<=0 || (long)bounds.outWidth*bounds.outHeight>5600000L) throw new IOException();
                Bitmap bitmap=BitmapFactory.decodeByteArray(bytes,0,bytes.length);
                if (bitmap==null) throw new IOException();
                var reader=TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
                reader.process(InputImage.fromBitmap(bitmap,0)).addOnSuccessListener(text -> {
                    JSArray words=new JSArray();
                    for (var block:text.getTextBlocks()) for(var line:block.getLines()) for(var word:line.getElements()){
                        var box=word.getBoundingBox();
                        if (box==null || words.length()>=3000) continue;
                        JSObject w=new JSObject();
                        w.put("text",word.getText());w.put("x",box.left);w.put("y",box.centerY());w.put("height",box.height());
                        words.put(w);
                    }
                    JSObject data=new JSObject();data.put("words",words);call.resolve(data);
                }).addOnFailureListener(e -> call.reject("image"))
                  .addOnCompleteListener(v -> {reader.close();bitmap.recycle();});
            } catch(Exception e){ call.reject("image"); }
        });
    }

    @PluginMethod public void saveDocument(PluginCall call) {
        Intent pick=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
        String filename=call.getString("name","TimeKing.csv");
        pick.setType(filename.endsWith(".json")?"application/json":"text/csv");
        pick.putExtra(Intent.EXTRA_TITLE,filename);
        startActivityForResult(call,pick,"document");
    }
    @ActivityCallback private void document(PluginCall call,ActivityResult result){
        if(call==null)return;
        Intent data=result.getData();
        if(result.getResultCode()!=Activity.RESULT_OK || data==null || data.getData()==null){call.reject("cancel");return;}
        io.execute(() -> {
            try(OutputStream out=getContext().getContentResolver().openOutputStream(data.getData(),"wt")){
                out.write(call.getString("text","").getBytes(StandardCharsets.UTF_8));
                call.resolve();
            }catch(Exception e){call.reject("file");}
        });
    }
}
