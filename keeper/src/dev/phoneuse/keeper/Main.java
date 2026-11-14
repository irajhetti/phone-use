package dev.phoneuse.keeper;

import android.app.Activity;
import android.os.Bundle;
import android.widget.Toast;

/** Tapping the icon runs one check now and starts the 5-minute chain. */
public class Main extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Toast.makeText(this, Keeper.tick(this), Toast.LENGTH_LONG).show();
        finish();
    }
}
