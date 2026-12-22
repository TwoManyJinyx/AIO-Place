package com.twomanyjinyx.aioplace

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.IBinder
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.util.Log
import java.io.IOException

class PersistentAlarmService : Service() {
  private var player: MediaPlayer? = null
  private var alarmId: String? = null
  private var alarmTitle: String = "Schedule alarm"

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      stopRinging()
      return START_NOT_STICKY
    }

    val preferences = getSharedPreferences(PersistentAlarmScheduler.PREFS_NAME, Context.MODE_PRIVATE)
    alarmId = intent?.getStringExtra(PersistentAlarmScheduler.EXTRA_ALARM_ID)
      ?: preferences.getString(ACTIVE_ALARM_ID, null)
    alarmTitle = intent?.getStringExtra(PersistentAlarmScheduler.EXTRA_ALARM_TITLE)
      ?: preferences.getString(ACTIVE_ALARM_TITLE, null)
      ?: "Schedule alarm"

    if (alarmId == null) {
      stopSelf(startId)
      return START_NOT_STICKY
    }

    preferences.edit()
      .putString(ACTIVE_ALARM_ID, alarmId)
      .putString(ACTIVE_ALARM_TITLE, alarmTitle)
      .apply()

    createAlarmChannel()
    startForeground(NOTIFICATION_ID, buildAlarmNotification())
    startRingtone()
    startVibration()
    return START_STICKY
  }

  override fun onDestroy() {
    player?.release()
    player = null
    vibrator().cancel()
    super.onDestroy()
  }

  private fun startRingtone() {
    if (player?.isPlaying == true) return
    val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
      ?: Settings.System.DEFAULT_NOTIFICATION_URI
    val newPlayer = MediaPlayer()
    try {
      newPlayer.setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build(),
      )
      newPlayer.setWakeMode(this, android.os.PowerManager.PARTIAL_WAKE_LOCK)
      newPlayer.setDataSource(this, alarmUri)
      newPlayer.isLooping = true
      newPlayer.prepare()
      newPlayer.start()
      player = newPlayer
    } catch (error: IOException) {
      newPlayer.release()
      Log.e(TAG, "Could not start the alarm sound.", error)
      updateNotification("Alarm sound unavailable. Check your default alarm tone.")
    } catch (error: IllegalStateException) {
      newPlayer.release()
      Log.e(TAG, "The alarm sound could not be started.", error)
      updateNotification("Alarm sound unavailable. Check your default alarm tone.")
    }
  }

  private fun startVibration() {
    if (!vibrator().hasVibrator()) return
    val pattern = longArrayOf(0, 900, 350, 900, 350)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      vibrator().vibrate(VibrationEffect.createWaveform(pattern, 0))
    } else {
      @Suppress("DEPRECATION")
      vibrator().vibrate(pattern, 0)
    }
  }

  private fun vibrator(): Vibrator =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (getSystemService(VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      getSystemService(VIBRATOR_SERVICE) as Vibrator
    }

  private fun stopRinging() {
    player?.let {
      if (it.isPlaying) it.stop()
      it.release()
    }
    player = null
    vibrator().cancel()
    getSharedPreferences(PersistentAlarmScheduler.PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .remove(ACTIVE_ALARM_ID)
      .remove(ACTIVE_ALARM_TITLE)
      .apply()
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun createAlarmChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Active schedule alarms",
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "An active alarm continues until you stop it."
      setSound(null, null)
      enableVibration(false)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
  }

  private fun buildAlarmNotification(body: String = alarmTitle): Notification {
    val activityIntent = Intent(this, PersistentAlarmActivity::class.java)
      .putExtra(PersistentAlarmScheduler.EXTRA_ALARM_ID, alarmId)
      .putExtra(PersistentAlarmScheduler.EXTRA_ALARM_TITLE, alarmTitle)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    val fullScreenIntent = PendingIntent.getActivity(
      this,
      FULL_SCREEN_REQUEST_CODE,
      activityIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val stopPendingIntent = PendingIntent.getService(
      this,
      STOP_REQUEST_CODE,
      stopIntent(this),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }

    return builder
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle("AIO Place alarm")
      .setContentText(body)
      .setCategory(Notification.CATEGORY_ALARM)
      .setPriority(Notification.PRIORITY_MAX)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setContentIntent(fullScreenIntent)
      .setFullScreenIntent(fullScreenIntent, true)
      .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop alarm", stopPendingIntent)
      .build()
  }

  private fun updateNotification(body: String) {
    getSystemService(NotificationManager::class.java).notify(
      NOTIFICATION_ID,
      buildAlarmNotification(body),
    )
  }

  companion object {
    const val ACTION_STOP = "com.twomanyjinyx.aioplace.PERSISTENT_ALARM_STOP"
    private const val CHANNEL_ID = "active-schedule-alarms"
    private const val NOTIFICATION_ID = 8201
    private const val FULL_SCREEN_REQUEST_CODE = 8202
    private const val STOP_REQUEST_CODE = 8203
    private const val ACTIVE_ALARM_ID = "active-alarm-id"
    private const val ACTIVE_ALARM_TITLE = "active-alarm-title"
    private const val TAG = "PersistentAlarm"

    fun startIntent(context: Context, id: String, title: String) =
      Intent(context, PersistentAlarmService::class.java)
        .putExtra(PersistentAlarmScheduler.EXTRA_ALARM_ID, id)
        .putExtra(PersistentAlarmScheduler.EXTRA_ALARM_TITLE, title)

    fun stopIntent(context: Context) =
      Intent(context, PersistentAlarmService::class.java).setAction(ACTION_STOP)
  }
}
