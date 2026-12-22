package com.twomanyjinyx.aioplace

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

internal object PersistentAlarmScheduler {
  const val PREFS_NAME = "aio-persistent-alarms"
  const val ALARMS_KEY = "scheduled-alarms"
  const val ACTION_FIRE = "com.twomanyjinyx.aioplace.PERSISTENT_ALARM_FIRE"
  const val EXTRA_ALARM_ID = "alarmId"
  const val EXTRA_ALARM_TITLE = "alarmTitle"

  fun schedule(context: Context, alarms: JSONArray) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val storedAlarms = JSONArray()
    for (index in 0 until alarms.length()) {
      val alarm = alarms.optJSONObject(index) ?: continue
      val alarmId = alarm.optString("id")
      val title = alarm.optString("title")
      val timestamp = alarm.optLong("timestamp")
      if (alarmId.isBlank() || title.isBlank() || timestamp <= System.currentTimeMillis()) continue
      storedAlarms.put(JSONObject().put("id", alarmId).put("title", title).put("timestamp", timestamp))
    }

    if (storedAlarms.length() > 0 &&
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
      !alarmManager.canScheduleExactAlarms()
    ) {
      cancelStoredAlarms(context)
      context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit().remove(ALARMS_KEY).apply()
      throw SecurityException("Allow exact alarms in Android Settings to use persistent alarms.")
    }

    cancelStoredAlarms(context)
    try {
      for (index in 0 until storedAlarms.length()) {
        val alarm = storedAlarms.getJSONObject(index)
        alarmManager.setExactAndAllowWhileIdle(
          AlarmManager.RTC_WAKEUP,
          alarm.getLong("timestamp"),
          alarmPendingIntent(context, alarm.getString("id"), alarm.getString("title")),
        )
      }
      context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit().putString(ALARMS_KEY, storedAlarms.toString()).apply()
    } catch (error: SecurityException) {
      cancelPendingAlarms(context, storedAlarms)
      context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit().remove(ALARMS_KEY).apply()
      throw error
    }
  }

  fun restoreStoredAlarms(context: Context) {
    val preferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val alarms = try {
      JSONArray(preferences.getString(ALARMS_KEY, "[]"))
    } catch (error: JSONException) {
      Log.e("PersistentAlarm", "Could not restore saved alarms.", error)
      JSONArray()
    }
    try {
      schedule(context, alarms)
    } catch (error: SecurityException) {
      Log.e("PersistentAlarm", "Exact alarm access is not available.", error)
    }
  }

  private fun cancelStoredAlarms(context: Context) {
    val preferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val alarms = try {
      JSONArray(preferences.getString(ALARMS_KEY, "[]"))
    } catch (error: JSONException) {
      Log.e("PersistentAlarm", "Could not read saved alarms.", error)
      JSONArray()
    }
    cancelPendingAlarms(context, alarms)
  }

  private fun cancelPendingAlarms(context: Context, alarms: JSONArray) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    for (index in 0 until alarms.length()) {
      val alarm = alarms.optJSONObject(index) ?: continue
      val alarmId = alarm.optString("id")
      if (alarmId.isBlank()) continue
      val intent = Intent(context, PersistentAlarmReceiver::class.java)
        .setAction(ACTION_FIRE)
        .putExtra(EXTRA_ALARM_ID, alarmId)
      val pendingIntent = PendingIntent.getBroadcast(
        context,
        alarmId.hashCode(),
        intent,
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE,
      )
      pendingIntent?.let {
        alarmManager.cancel(it)
        it.cancel()
      }
    }
  }

  private fun alarmPendingIntent(context: Context, id: String, title: String): PendingIntent {
    val intent = Intent(context, PersistentAlarmReceiver::class.java)
      .setAction(ACTION_FIRE)
      .putExtra(EXTRA_ALARM_ID, id)
      .putExtra(EXTRA_ALARM_TITLE, title)
    return PendingIntent.getBroadcast(
      context,
      id.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
