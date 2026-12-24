package com.mattiadercole.spesesmart;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class PaymentNotificationListenerService extends NotificationListenerService {

    public static final String PREFS_NAME = "spesesmart_pay_prefs";
    public static final String QUEUE_PREFS = "spesesmart_pay_queue";
    public static final String KEY_ENABLED = "enabled";
    public static final String KEY_BROAD_MODE = "broadMode";
    public static final String KEY_PENDING_JSON = "pending_transactions";
    public static final String KEY_DEBUG_LOG_JSON = "debug_log_entries";

    private static final Object QUEUE_LOCK = new Object();
    private static final Object LOG_LOCK = new Object();
    private static final int MAX_DEBUG_LOG_ENTRIES = 15;

    // 120-second deduplication window (covers Google Wallet + Bank app double notifications)
    private static final long DEDUP_WINDOW_MS = 120_000L;
    private static final ConcurrentHashMap<String, Long> RECENT_CACHE = new ConcurrentHashMap<>();

    private static final Map<String, String> KNOWN_PAYMENT_PACKAGES = new HashMap<>();
    static {
        // Google Pay / Google Wallet
        KNOWN_PAYMENT_PACKAGES.put("com.google.android.apps.walletnfcrel", "Google Pay");
        KNOWN_PAYMENT_PACKAGES.put("com.google.android.apps.nbu.paisa.user", "Google Pay");
        KNOWN_PAYMENT_PACKAGES.put("com.google.android.gms", "Google Pay");

        // Samsung Pay / Samsung Wallet
        KNOWN_PAYMENT_PACKAGES.put("com.samsung.android.spay", "Samsung Pay");
        KNOWN_PAYMENT_PACKAGES.put("com.samsung.android.spaymini", "Samsung Pay");
        KNOWN_PAYMENT_PACKAGES.put("com.samsung.android.samsungpay.gear", "Samsung Pay");

        // Digital Wallets & Italian / European Banking Apps
        KNOWN_PAYMENT_PACKAGES.put("com.paypal.android.p2pmobile", "PayPal");
        KNOWN_PAYMENT_PACKAGES.put("com.satispay.customer", "Satispay");
        KNOWN_PAYMENT_PACKAGES.put("com.revolut.revolut", "Revolut");
        KNOWN_PAYMENT_PACKAGES.put("com.imaginecurve.curve.prd", "Curve");
        KNOWN_PAYMENT_PACKAGES.put("com.transferwise.android", "Wise");
        KNOWN_PAYMENT_PACKAGES.put("de.number26.android", "N26");
        KNOWN_PAYMENT_PACKAGES.put("it.hype.app", "Hype");
        KNOWN_PAYMENT_PACKAGES.put("com.bbva.nxt_italy", "BBVA");
        KNOWN_PAYMENT_PACKAGES.put("com.bbva.bbvacontigo", "BBVA");
        KNOWN_PAYMENT_PACKAGES.put("com.intesasanpaolo.mobile", "Intesa Sanpaolo");
        KNOWN_PAYMENT_PACKAGES.put("com.latuabancaperandroid", "Intesa Sanpaolo");
        KNOWN_PAYMENT_PACKAGES.put("com.intesasanpaolo.isybank", "Isybank");
        KNOWN_PAYMENT_PACKAGES.put("com.fineco.it", "Fineco");
        KNOWN_PAYMENT_PACKAGES.put("com.unicredit", "UniCredit");
        KNOWN_PAYMENT_PACKAGES.put("it.unicredit.mobile", "UniCredit");
        KNOWN_PAYMENT_PACKAGES.put("it.buddybank.app", "Buddybank");
        KNOWN_PAYMENT_PACKAGES.put("it.poste.postepay", "PostePay");
        KNOWN_PAYMENT_PACKAGES.put("posteitaliane.posteapp.appbpol", "BancoPosta");
        KNOWN_PAYMENT_PACKAGES.put("com.nexi.nexipay", "Nexi Pay");
        KNOWN_PAYMENT_PACKAGES.put("com.ing.mobile", "ING");
        KNOWN_PAYMENT_PACKAGES.put("it.ingdirect.app", "ING");
        KNOWN_PAYMENT_PACKAGES.put("com.traderepublic.app", "Trade Republic");
        KNOWN_PAYMENT_PACKAGES.put("com.bper.smart", "BPER");
        KNOWN_PAYMENT_PACKAGES.put("it.bnl.apps.banking", "BNL");
        KNOWN_PAYMENT_PACKAGES.put("com.mediolanum.android.fullbanca", "Mediolanum");
        KNOWN_PAYMENT_PACKAGES.put("it.sella.android", "Banca Sella");
        KNOWN_PAYMENT_PACKAGES.put("com.illimity.bank", "Illimity");
        KNOWN_PAYMENT_PACKAGES.put("com.myklarnapayment", "Klarna");
        KNOWN_PAYMENT_PACKAGES.put("com.americanexpress.android.acctsvcs.it", "Amex");
        KNOWN_PAYMENT_PACKAGES.put("it.tinaba.android", "Tinaba");
    }

    private static final Pattern PAYMENT_KEYWORD_PATTERN = Pattern.compile(
        "(pagat[oa]|pagamento|addebito|addebitat[oa]|acquisto|speso|spesa|autorizzat[oa]|autorizzazione|transazione|bonifico|accredito|accreditat[oa]|rimborso|ricevut[oa]|paid|payment|charged|spent|debited|credited|purchase|refund)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern BLOCKLIST_PATTERN = Pattern.compile(
        "(otp|codice di verifica|codice usa e getta|codice temporaneo|verification code|security code|one[- ]time|password|pin di|pin carta|offerta|promozione|sconto del|invita un amico|cashback disponibile|nuovo messaggio|aggiornamento app|pre[- ]?autorizzaz|non autorizzat|rifiutat[oa]|negat[oa]|fallit[oa]|annullat[oa]|stornat[oa]|declined|failed|cancelled|saldo disponibile|estratto conto|scadenza carta)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern INCOME_PATTERN = Pattern.compile(
        "(ricevut[oa]|accredito|accreditat[oa]|rimborso|bonifico in entrata|stipendio|received|refund|credited|cashback ottenuto)",
        Pattern.CASE_INSENSITIVE
    );

    // Matches: € 12,50 | 12,50 € | 1.250,50€ | EUR 12.50 | 25 EUR | €12.50
    private static final Pattern CURRENCY_PATTERN = Pattern.compile(
        "(?:€|eur)\\s*(\\d{1,3}(?:[.,]\\d{3})*(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)|" +
        "(\\d{1,3}(?:[.,]\\d{3})*(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)\\s*(?:€|eur\\b)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern MERCHANT_AFTER_PREP = Pattern.compile(
        "(?:presso|da|at|to)\\s+([A-Za-z0-9À-ÿ&'.,\\- ]{2,42})",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern OTP_REDACT_PATTERN = Pattern.compile("\\b\\d{5,8}\\b");

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || sbn.getNotification() == null) return;

        String pkg = sbn.getPackageName();
        if (pkg == null || pkg.equals(getPackageName())) return;

        Notification notif = sbn.getNotification();
        if ((notif.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;
        if ((notif.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_ENABLED, true)) return;
        // Safe default: false (listen only to known wallets & banking apps unless user enables broadMode)
        boolean broadMode = prefs.getBoolean(KEY_BROAD_MODE, false);

        String knownSource = KNOWN_PAYMENT_PACKAGES.get(pkg);
        boolean isKnownPackage = knownSource != null;
        if (!isKnownPackage && !broadMode) return;

        Bundle extras = notif.extras;
        if (extras == null) return;

        String title = safeString(extras.getCharSequence(Notification.EXTRA_TITLE));
        String text = safeString(extras.getCharSequence(Notification.EXTRA_TEXT));
        String bigText = safeString(extras.getCharSequence(Notification.EXTRA_BIG_TEXT));
        String body = !bigText.isEmpty() ? bigText : text;
        String combined = (title + " " + body).trim();
        if (combined.isEmpty()) return;

        String sourceName = knownSource != null ? knownSource : extractReadableAppName(pkg);

        if (BLOCKLIST_PATTERN.matcher(combined).find()) {
            if (isKnownPackage) {
                appendDebugLog(getApplicationContext(), pkg, sourceName, "ignored", "blocklist", 0, "", combined);
            }
            return;
        }

        boolean hasPaymentKeyword = PAYMENT_KEYWORD_PATTERN.matcher(combined).find();
        // Google Play Services (gms) or unknown broad packages must also contain a payment keyword
        if ((!isKnownPackage || "com.google.android.gms".equals(pkg)) && !hasPaymentKeyword) {
            if (isKnownPackage && CURRENCY_PATTERN.matcher(combined).find()) {
                appendDebugLog(getApplicationContext(), pkg, sourceName, "ignored", "missing_keyword", 0, "", combined);
            }
            return;
        }

        double amount = extractAmount(combined);
        if (amount <= 0.0 || amount > 100000.0) {
            if (isKnownPackage && hasPaymentKeyword) {
                appendDebugLog(getApplicationContext(), pkg, sourceName, "ignored", "no_valid_amount", 0, "", combined);
            }
            return;
        }

        String txType = INCOME_PATTERN.matcher(combined).find() ? "income" : "expense";
        String merchant = extractMerchant(title, body, sourceName);

        String dupReason = checkAndRecordDeduplication(pkg, amount, txType);
        if (dupReason != null) {
            appendDebugLog(getApplicationContext(), pkg, sourceName, "ignored", dupReason, amount, merchant, combined);
            return;
        }

        try {
            long now = System.currentTimeMillis();
            String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(now));
            JSONObject tx = new JSONObject();
            tx.put("id", now);
            tx.put("source", sourceName);
            tx.put("merchant", merchant);
            tx.put("amount", Math.round(amount * 100.0) / 100.0);
            tx.put("type", txType);
            tx.put("date", today);
            tx.put("packageName", pkg);

            appendDebugLog(getApplicationContext(), pkg, sourceName, "accepted", "ok", amount, merchant, combined);
            enqueueAndEmit(getApplicationContext(), tx);
        } catch (Exception ignored) {
        }
    }

    /**
     * Checks both same-package and cross-package (Google Pay + Bank app) deduplication within 120s.
     * Returns null if unique (and records keys), or the duplicate reason string if suppressed.
     */
    public static String checkAndRecordDeduplication(String pkg, double amount, String txType) {
        long cents = Math.round(amount * 100);
        String samePkgKey = "pkg|" + pkg + "|" + cents + "|" + txType;
        String crossPkgKey = "cross|" + cents + "|" + txType;
        long now = System.currentTimeMillis();

        Long prevSame = RECENT_CACHE.get(samePkgKey);
        if (prevSame != null && (now - prevSame) < DEDUP_WINDOW_MS) {
            return "duplicate_same_app";
        }
        Long prevCross = RECENT_CACHE.get(crossPkgKey);
        if (prevCross != null && (now - prevCross) < DEDUP_WINDOW_MS) {
            return "duplicate_cross_app";
        }

        RECENT_CACHE.put(samePkgKey, now);
        RECENT_CACHE.put(crossPkgKey, now);
        pruneDedupCache(now);
        return null;
    }

    public static void appendDebugLog(Context ctx, String pkg, String source, String status, String reason, double amount, String merchant, String rawText) {
        if (ctx == null) return;
        synchronized (LOG_LOCK) {
            SharedPreferences qPrefs = ctx.getSharedPreferences(QUEUE_PREFS, MODE_PRIVATE);
            String existingRaw = qPrefs.getString(KEY_DEBUG_LOG_JSON, "[]");
            try {
                JSONArray arr = new JSONArray(existingRaw);
                long now = System.currentTimeMillis();
                String timeStr = new SimpleDateFormat("HH:mm:ss", Locale.US).format(new Date(now));
                String preview = sanitizePreview(rawText);

                JSONObject entry = new JSONObject();
                entry.put("ts", now);
                entry.put("time", timeStr);
                entry.put("pkg", pkg != null ? pkg : "");
                entry.put("source", source != null ? source : "");
                entry.put("status", status != null ? status : "ignored");
                entry.put("reason", reason != null ? reason : "");
                entry.put("amount", Math.round(amount * 100.0) / 100.0);
                entry.put("merchant", merchant != null ? merchant : "");
                entry.put("preview", preview);

                JSONArray updated = new JSONArray();
                updated.put(entry);
                int limit = Math.min(arr.length(), MAX_DEBUG_LOG_ENTRIES - 1);
                for (int i = 0; i < limit; i++) {
                    updated.put(arr.get(i));
                }
                qPrefs.edit().putString(KEY_DEBUG_LOG_JSON, updated.toString()).apply();
            } catch (Exception ignored) {
            }
        }
    }

    private static String sanitizePreview(String raw) {
        if (raw == null || raw.isEmpty()) return "";
        String cleaned = OTP_REDACT_PATTERN.matcher(raw).replaceAll("[***]");
        cleaned = cleaned.replaceAll("\\s+", " ").trim();
        if (cleaned.length() > 80) cleaned = cleaned.substring(0, 77) + "...";
        return cleaned;
    }

    public static void enqueueAndEmit(Context ctx, JSONObject tx) {
        if (ctx == null || tx == null) return;
        synchronized (QUEUE_LOCK) {
            SharedPreferences qPrefs = ctx.getSharedPreferences(QUEUE_PREFS, MODE_PRIVATE);
            String existingRaw = qPrefs.getString(KEY_PENDING_JSON, "[]");
            try {
                JSONArray arr = new JSONArray(existingRaw);
                arr.put(tx);
                // Keep bounded at max 100 queued items
                if (arr.length() > 100) {
                    JSONArray trimmed = new JSONArray();
                    for (int i = arr.length() - 100; i < arr.length(); i++) {
                        trimmed.put(arr.get(i));
                    }
                    arr = trimmed;
                }
                qPrefs.edit().putString(KEY_PENDING_JSON, arr.toString()).apply();
            } catch (Exception ignored) {
            }
        }
        PaymentNotificationPlugin.emitPaymentToJs(tx);
    }

    private static void pruneDedupCache(long now) {
        if (RECENT_CACHE.size() < 40) return;
        for (Map.Entry<String, Long> entry : RECENT_CACHE.entrySet()) {
            if ((now - entry.getValue()) > DEDUP_WINDOW_MS) {
                RECENT_CACHE.remove(entry.getKey());
            }
        }
    }

    private static String safeString(CharSequence cs) {
        return cs == null ? "" : cs.toString().replaceAll("\\s+", " ").trim();
    }

    private static double extractAmount(String text) {
        Matcher m = CURRENCY_PATTERN.matcher(text);
        if (!m.find()) return -1;
        String numStr = m.group(1) != null ? m.group(1) : m.group(2);
        if (numStr == null) return -1;
        return parseFlexibleDecimal(numStr);
    }

    private static double parseFlexibleDecimal(String raw) {
        String s = raw.trim();
        int lastComma = s.lastIndexOf(',');
        int lastDot = s.lastIndexOf('.');

        if (lastComma >= 0 && lastDot >= 0) {
            if (lastComma > lastDot) {
                // European format: 1.250,50
                s = s.replace(".", "").replace(",", ".");
            } else {
                // US format: 1,250.50
                s = s.replace(",", "");
            }
        } else if (lastComma >= 0) {
            int digitsAfter = s.length() - lastComma - 1;
            if (digitsAfter == 3) {
                s = s.replace(",", "");
            } else {
                s = s.replace(",", ".");
            }
        } else if (lastDot >= 0) {
            int digitsAfter = s.length() - lastDot - 1;
            if (digitsAfter == 3) {
                s = s.replace(".", "");
            }
        }

        try {
            return Double.parseDouble(s);
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    private static String extractMerchant(String title, String body, String sourceName) {
        if (!title.isEmpty() && !isGenericTitle(title)) {
            // Strip trailing currency amount if title is like "Esselunga - € 24,50"
            String cleaned = CURRENCY_PATTERN.matcher(title).replaceAll("").replaceAll("[\\-•:|]+$", "").trim();
            if (cleaned.length() >= 2) return cleaned;
        }

        Matcher m = MERCHANT_AFTER_PREP.matcher(body);
        if (m.find()) {
            String found = m.group(1).split("[.!\\n]")[0].trim();
            found = CURRENCY_PATTERN.matcher(found).replaceAll("").trim();
            if (found.length() >= 2) return found;
        }

        if (!body.isEmpty()) {
            String compact = CURRENCY_PATTERN.matcher(body).replaceAll("").replaceAll("\\s+", " ").trim();
            if (compact.length() > 38) compact = compact.substring(0, 38).trim();
            if (compact.length() >= 3) return compact;
        }

        return sourceName;
    }

    private static boolean isGenericTitle(String title) {
        String lower = title.toLowerCase(Locale.ROOT);
        return lower.equals("google pay") ||
               lower.equals("google wallet") ||
               lower.equals("samsung pay") ||
               lower.equals("samsung wallet") ||
               lower.equals("pagamento") ||
               lower.equals("pagamento effettuato") ||
               lower.equals("pagamento autorizzato") ||
               lower.equals("acquisto") ||
               lower.equals("addebito") ||
               lower.equals("notifica") ||
               lower.equals("transazione");
    }

    private static String extractReadableAppName(String pkg) {
        String[] parts = pkg.split("\\.");
        if (parts.length == 0) return "Pagamento App";
        String candidate = parts[parts.length - 1];
        if (candidate.equalsIgnoreCase("app") || candidate.equalsIgnoreCase("android") || candidate.equalsIgnoreCase("mobile")) {
            candidate = parts.length >= 2 ? parts[parts.length - 2] : candidate;
        }
        if (candidate.isEmpty()) return "Pagamento App";
        return candidate.substring(0, 1).toUpperCase(Locale.ROOT) + candidate.substring(1);
    }
}
