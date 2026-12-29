import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
const root='android/app/src/main/';
const dest=root+'java/com/hachngochai/timeking/';
const change=(path,pattern,value)=>{
  const before=readFileSync(path,'utf8');
  if(!pattern.test(before))throw Error('Unexpected Android template: '+path);
  writeFileSync(path,before.replace(pattern,value));
};
for(const f of ['MainActivity.java','TimeKingPlugin.java'])copyFileSync(f,dest+f);
const gradle='android/app/build.gradle';
change(gradle,/versionCode\s*=?\s*1\b/,'versionCode = 10001');
change(gradle,/versionName\s*=?\s*"1\.0"/,'versionName = "1.0.0-beta.1"');
change('android/variables.gradle',/minSdkVersion\s*=\s*\d+/,'minSdkVersion = 26');
writeFileSync(gradle,`
dependencies {
  implementation 'com.google.firebase:firebase-auth:23.2.0'
  implementation 'androidx.credentials:credentials:1.5.0'
  implementation 'androidx.credentials:credentials-play-services-auth:1.5.0'
  implementation 'com.google.android.libraries.identity.googleid:googleid:1.1.1'
  implementation 'com.google.mlkit:text-recognition:16.0.1'
}
`,{flag:'a'});
const manifest=root+'AndroidManifest.xml';
change(manifest,/android:allowBackup="true"/,'android:allowBackup="false" android:usesCleartextTraffic="false"');
change(manifest,/android:(roundIcon|icon)="@mipmap\/[^"]+"/g,'android:$1="@drawable/timeking"');
writeFileSync(root+'res/drawable/timeking.xml',`<vector xmlns:android="http://schemas.android.com/apk/res/android"
  android:width="96dp" android:height="96dp" android:viewportWidth="40" android:viewportHeight="40">
  <path android:fillColor="#6052DF" android:pathData="M10,0 H30 Q40,0 40,10 V30 Q40,40 30,40 H10 Q0,40 0,30 V10 Q0,0 10,0 Z"/>
  <path android:fillColor="#FFFFFF" android:strokeColor="#FFFFFF" android:strokeWidth="1.6" android:strokeLineJoin="round"
    android:pathData="M8.5,14.2 L15.3,18.6 L20,10 L24.7,18.6 L31.5,14.2 L28.3,25.2 H11.7 Z"/>
  <path android:strokeColor="#FFFFFF" android:strokeWidth="2.5" android:strokeLineCap="round" android:pathData="M13,29 H27"/>
</vector>`);
change(root+'res/values/styles.xml',/<style name="AppTheme.NoActionBarLaunch"[^>]*>[\s\S]*?<\/style>/,`<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
    <item name="windowSplashScreenBackground">#F6F7FB</item>
    <item name="windowSplashScreenAnimatedIcon">@drawable/timeking</item>
    <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
  </style>`);
// FirebaseInitProvider reads standard Android resources. No account tokens or service credentials needed.
const response=await fetch('https://timeking-api.kiostore.workers.dev/v1/config',{redirect:'error',signal:AbortSignal.timeout(15000)});
if(!response.ok)throw Error('Public config unavailable '+response.status);
const {apiKey,projectId}=await response.json();
if(projectId!=='timeking-c0bb2'||!/^[\w-]{30,60}$/.test(apiKey))throw Error('Unexpected Firebase project');
writeFileSync(root+'res/values/firebase.xml',`<resources>
  <string name="google_app_id" translatable="false">1:47982890126:android:8141ae20d7ecbb3d318ddf</string>
  <string name="google_api_key" translatable="false">${apiKey}</string>
  <string name="project_id" translatable="false">${projectId}</string>
  <string name="gcm_defaultSenderId" translatable="false">47982890126</string>
</resources>`);
