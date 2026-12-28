// Copyright (C) 2026 shizukaprotect
// SPDX-License-Identifier: GPL-3.0-only
package com.shizukaprotect.shizfit;

import android.annotation.TargetApi;
import android.content.Context;
import android.content.pm.PackageManager;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.InsertRecordsResponse;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.Metadata;
import android.os.Build;
import android.os.OutcomeReceiver;
import java.time.Instant;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Biten antrenmanı telefonun ortak sağlık kaydına (Health Connect) ekler. Yalnızca kullanıcı açarsa ve izin
 * verirse yazar; hiçbir şey okumaz. Android 14 ile sistemin içinde geldiği için ek kitaplık gerekmez.
 */
final class Saglik {
    static final String IZIN = "android.permission.health.WRITE_EXERCISE";

    private Saglik() {}

    /** "" telefonda yok, "kapali" izin yok, "acik" yazılabilir. */
    static String durum(Context c) {
        if (Build.VERSION.SDK_INT < 34 || c.getSystemService(Context.HEALTHCONNECT_SERVICE) == null) return "";
        return c.checkSelfPermission(IZIN) == PackageManager.PERMISSION_GRANTED ? "acik" : "kapali";
    }

    /** v: {"id", "ad", "bas", "son"}; bas ve son milisaniye. Sonuç sayfaya onSaglik ile bildirilir. */
    @TargetApi(34)
    static void yaz(MainActivity a, String v) {
        try {
            JSONObject o = new JSONObject(v);
            // Aynı kimlikle yazılan antrenman yenisini eklemez, eskisinin yerine geçer.
            Metadata kimlik = new Metadata.Builder().setClientRecordId(o.getString("id")).setClientRecordVersion(o.getLong("son")).build();
            ExerciseSessionRecord antrenman = new ExerciseSessionRecord.Builder(kimlik, Instant.ofEpochMilli(o.getLong("bas")), Instant.ofEpochMilli(o.getLong("son")),
                ExerciseSessionType.EXERCISE_SESSION_TYPE_STRENGTH_TRAINING).setTitle(o.getString("ad")).build();
            a.getSystemService(HealthConnectManager.class).insertRecords(List.of(antrenman), a.getMainExecutor(), new OutcomeReceiver<InsertRecordsResponse, HealthConnectException>() {
                @Override
                public void onResult(InsertRecordsResponse r) {
                    a.saglikSonucu(true);
                }

                @Override
                public void onError(HealthConnectException e) {
                    a.saglikSonucu(false);
                }
            });
        } catch (JSONException | RuntimeException e) { // izin bu sırada geri alınmış olabilir
            a.saglikSonucu(false);
        }
    }
}
