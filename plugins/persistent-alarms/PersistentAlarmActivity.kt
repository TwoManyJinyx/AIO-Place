package com.twomanyjinyx.aioplace

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class PersistentAlarmActivity : Activity() {
  private lateinit var titleView: TextView

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    showOverLockScreen()
    setContentView(createAlarmView())
    updateTitle(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    updateTitle(intent)
  }

  private fun showOverLockScreen() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
          WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
          WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
      )
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    window.statusBarColor = Color.rgb(18, 24, 21)
    window.navigationBarColor = Color.rgb(18, 24, 21)
  }

  private fun createAlarmView(): LinearLayout {
    val container = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(32, 40, 32, 40)
      setBackgroundColor(Color.rgb(18, 24, 21))
    }
    val label = TextView(this).apply {
      text = "AIO PLACE · SCHEDULE ALARM"
      setTextColor(Color.rgb(126, 218, 165))
      textSize = 12f
      gravity = Gravity.CENTER
      letterSpacing = 0.08f
    }
    titleView = TextView(this).apply {
      setTextColor(Color.WHITE)
      textSize = 30f
      gravity = Gravity.CENTER
      setPadding(0, 20, 0, 38)
    }
    val stopButton = Button(this).apply {
      text = "Stop alarm"
      setTextColor(Color.WHITE)
      textSize = 16f
      setBackgroundColor(Color.rgb(24, 112, 73))
      setOnClickListener { stopAlarm() }
    }
    container.addView(label)
    container.addView(titleView)
    container.addView(
      stopButton,
      LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      ),
    )
    return container
  }

  private fun updateTitle(intent: Intent?) {
    titleView.text = intent?.getStringExtra(PersistentAlarmScheduler.EXTRA_ALARM_TITLE)
      ?: "Your scheduled item is starting"
  }

  private fun stopAlarm() {
    startService(PersistentAlarmService.stopIntent(this))
    finish()
  }
}
