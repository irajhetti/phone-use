package dev.phoneuse.keeper;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;

/** Turns Wireless debugging back on at boot and every minute after. */
public class Keeper extends BroadcastReceiver {
    static final long EVERY_MS = 60 * 1000; // on a charger, so a 1-minute check costs nothing; Android may stretch it while idle

    @Override
    public void onReceive(Context ctx, Intent intent) {
        tick(ctx);
    }

    /** Returns a one-line status for the launcher toast. */
    static String tick(Context ctx) {
        String status;
        try {
            if (Settings.Global.getInt(ctx.getContentResolver(), "adb_wifi_enabled", 0) == 1) {
                status = "Wireless debugging is on";
            } else {
                Settings.Global.putInt(ctx.getContentResolver(), "adb_wifi_enabled", 1);
                status = "Turned Wireless debugging on";
            }
        } catch (SecurityException e) {
            status = "No permission: adb shell pm grant dev.phoneuse.keeper android.permission.WRITE_SECURE_SETTINGS";
        }
        Log.i("ADBKeeper", status);
        // Each run books the next one, so the chain survives the app being killed.
        PendingIntent next = PendingIntent.getBroadcast(ctx, 0, new Intent(ctx, Keeper.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + EVERY_MS, next);
        return status;
    }
}
