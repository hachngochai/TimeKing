package com.hachngochai.timeking;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(TimeKingPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
