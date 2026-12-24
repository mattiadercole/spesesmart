package com.mattiadercole.spesesmart;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

@CapacitorPlugin(name = "PaymentNotification")
public class PaymentNotificationPlugin extends Plugin {

    private static volatile PaymentNotificationPlugin activeInstance;

    @Override
    public void load() {
        activeInstance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (activeInstance == this) {
            activeInstance = null;
        }
        super.handleOnDestroy();
    }

    public static void emitPaymentToJs(JSONObject tx) {
        PaymentNotificationPlugin inst = activeInstance;
        if (inst == null || tx == null) return;
        try {
            JSObject jsObj = JSObject.fromJSONObject(tx);
            inst.notifyListeners("paymentDetected", jsObj, false);
        } catch (Exception ignored) {
        }
    }

    private boolean hasNotificationAccess() {
        Context ctx = getContext();
        if (ctx == null) return false;
        String enabledListeners = Settings.Secure.getString(
            ctx.getContentResolver(),
            "enabled_notification_listeners"
        );
        return enabledListeners != null && enabledListeners.contains(ctx.getPackageName());
    }

    @PluginMethod
    public void isPermissionGranted(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", hasNotificationAccess());
        call.resolve(ret);
    }

    @PluginMethod
    public void openPermissionSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Impossibile aprire le impostazioni notifiche: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openAppDetailsSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Impossibile aprire Info App: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getSettings(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(
            PaymentNotificationListenerService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        JSObject ret = new JSObject();
        ret.put("enabled", prefs.getBoolean(PaymentNotificationListenerService.KEY_ENABLED, true));
        ret.put("broadMode", prefs.getBoolean(PaymentNotificationListenerService.KEY_BROAD_MODE, false));
        ret.put("granted", hasNotificationAccess());
        call.resolve(ret);
    }

    @PluginMethod
    public void setSettings(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(
            PaymentNotificationListenerService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        boolean enabled = call.getBoolean("enabled", true);
        boolean broadMode = call.getBoolean("broadMode", false);
        prefs.edit()
            .putBoolean(PaymentNotificationListenerService.KEY_ENABLED, enabled)
            .putBoolean(PaymentNotificationListenerService.KEY_BROAD_MODE, broadMode)
            .apply();

        JSObject ret = new JSObject();
        ret.put("enabled", enabled);
        ret.put("broadMode", broadMode);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingTransactions(PluginCall call) {
        SharedPreferences qPrefs = getContext().getSharedPreferences(
            PaymentNotificationListenerService.QUEUE_PREFS,
            Context.MODE_PRIVATE
        );
        String raw = qPrefs.getString(PaymentNotificationListenerService.KEY_PENDING_JSON, "[]");
        qPrefs.edit().putString(PaymentNotificationListenerService.KEY_PENDING_JSON, "[]").apply();

        JSArray out = new JSArray();
        try {
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) {
                out.put(arr.get(i));
            }
        } catch (Exception ignored) {
        }

        JSObject ret = new JSObject();
        ret.put("transactions", out);
        call.resolve(ret);
    }

    @PluginMethod
    public void getDebugLog(PluginCall call) {
        SharedPreferences qPrefs = getContext().getSharedPreferences(
            PaymentNotificationListenerService.QUEUE_PREFS,
            Context.MODE_PRIVATE
        );
        String raw = qPrefs.getString(PaymentNotificationListenerService.KEY_DEBUG_LOG_JSON, "[]");
        JSArray out = new JSArray();
        try {
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) {
                out.put(arr.get(i));
            }
        } catch (Exception ignored) {
        }

        JSObject ret = new JSObject();
        ret.put("entries", out);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearDebugLog(PluginCall call) {
        SharedPreferences qPrefs = getContext().getSharedPreferences(
            PaymentNotificationListenerService.QUEUE_PREFS,
            Context.MODE_PRIVATE
        );
        qPrefs.edit().putString(PaymentNotificationListenerService.KEY_DEBUG_LOG_JSON, "[]").apply();
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void simulateNotification(PluginCall call) {
        try {
            long now = System.currentTimeMillis();
            String source = call.getString("source", "Google Pay");
            String merchant = call.getString("merchant", "Esselunga Supermercato");
            double amount = call.getDouble("amount", 18.50);
            String type = call.getString("type", "expense");
            boolean checkDedup = call.getBoolean("checkDedup", false);
            String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(now));
            String simPkg = "com.mattiadercole.spesesmart.sim." + source.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");

            if (checkDedup) {
                String dupReason = PaymentNotificationListenerService.checkAndRecordDeduplication(simPkg, amount, type);
                if (dupReason != null) {
                    PaymentNotificationListenerService.appendDebugLog(
                        getContext().getApplicationContext(),
                        simPkg, source, "ignored", dupReason, amount, merchant,
                        "[Test] " + source + " · " + merchant + " €" + amount
                    );
                    JSObject ret = new JSObject();
                    ret.put("ok", true);
                    ret.put("deduplicated", true);
                    ret.put("reason", dupReason);
                    call.resolve(ret);
                    return;
                }
            }

            JSONObject tx = new JSONObject();
            tx.put("id", now);
            tx.put("source", source);
            tx.put("merchant", merchant);
            tx.put("amount", Math.round(amount * 100.0) / 100.0);
            tx.put("type", type);
            tx.put("date", today);
            tx.put("packageName", simPkg);

            PaymentNotificationListenerService.appendDebugLog(
                getContext().getApplicationContext(),
                simPkg, source, "accepted", "simulated", amount, merchant,
                "[Test] " + source + " · " + merchant + " €" + amount
            );
            PaymentNotificationListenerService.enqueueAndEmit(getContext().getApplicationContext(), tx);

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("deduplicated", false);
            ret.put("transaction", JSObject.fromJSONObject(tx));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Errore simulazione pagamento: " + e.getMessage());
        }
    }
}
