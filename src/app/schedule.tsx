import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Linking, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ScheduleItem, useAppData } from '@/components/app-data';
import { ActionButton, AppLoading, AppStorageError, Card, EmptyState, Page, PageHeader, palette } from '@/components/app-ui';
import { openExactAlarmSettings, requestScheduleAlertPermission } from '@/components/schedule-notifications';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function displayTime(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getTimeParts(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  return {
    hour: String(hours % 12 || 12).padStart(2, '0'),
    minute: String(minutes).padStart(2, '0'),
    period: hours >= 12 ? 'PM' as const : 'AM' as const,
  };
}

function toStoredTime(hourText: string, minuteText: string, period: 'AM' | 'PM') {
  if (!/^\d{1,2}$/.test(hourText) || !/^\d{1,2}$/.test(minuteText)) return null;
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  const hours24 = (hour % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hours24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function isValidDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export default function ScheduleScreen() {
  const {
    schedule,
    goals,
    addScheduleItem,
    updateScheduleItem,
    deleteScheduleItem,
    toggleScheduleItem,
    updateGoalDeadline,
    scheduleAlertsEnabled,
    setScheduleAlertsEnabled,
    notificationError,
    setNotificationError,
    ready,
    storageError,
    retryStorage,
  } = useAppData();
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(dateKey(today));
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [menuItem, setMenuItem] = useState<ScheduleItem | null>(null);
  const [confirmItemDelete, setConfirmItemDelete] = useState(false);
  const [title, setTitle] = useState('');
  const [hour, setHour] = useState('09');
  const [minute, setMinute] = useState('00');
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');
  const [draftDate, setDraftDate] = useState(dateKey(today));
  const [linkedGoal, setLinkedGoal] = useState('');
  const [error, setError] = useState('');

  const calendarDays = useMemo(() => {
    const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const monthStart = new Date(month.getFullYear(), month.getMonth(), 1 - firstWeekday);
    return Array.from({ length: 42 }, (_, index) =>
      new Date(monthStart.getFullYear(), monthStart.getMonth(), monthStart.getDate() + index),
    );
  }, [month]);

  const selectedItems = schedule
    .filter((item) => item.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));
  const selectedDateText = new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  if (storageError) return <AppStorageError message={storageError} onRetry={retryStorage} />;
  if (!ready) return <AppLoading />;

  function moveMonth(amount: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  }

  function openNewItem() {
    setEditingItem(null);
    setTitle('');
    setHour('09');
    setMinute('00');
    setPeriod('AM');
    setDraftDate(selectedDate);
    setLinkedGoal('');
    setError('');
    setModalVisible(true);
  }

  function openEditItem(item: ScheduleItem) {
    setEditingItem(item);
    setTitle(item.title);
    const timeParts = getTimeParts(item.time);
    setHour(timeParts.hour);
    setMinute(timeParts.minute);
    setPeriod(timeParts.period);
    setDraftDate(item.date);
    setLinkedGoal(item.goalId ?? '');
    setError('');
    setModalVisible(true);
  }

  function closeModal() {
    setModalVisible(false);
    setEditingItem(null);
    setTitle('');
    setHour('09');
    setMinute('00');
    setPeriod('AM');
    setLinkedGoal('');
    setError('');
  }

  function saveItem() {
    if (!isValidDateKey(draftDate)) {
      setError('Use a real date in YYYY-MM-DD format.');
      return;
    }
    const time = toStoredTime(hour, minute, period);
    if (!time) {
      setError('Enter an hour from 1–12 and minutes from 00–59.');
      return;
    }

    if (editingItem?.type === 'deadline' && editingItem.goalId) {
      updateGoalDeadline(editingItem.goalId, draftDate, time);
    } else if (linkedGoal) {
      const goal = goals.find((item) => item.id === linkedGoal);
      if (!goal) {
        setError('Choose an existing savings goal.');
        return;
      }
      if (editingItem) deleteScheduleItem(editingItem.id);
      updateGoalDeadline(goal.id, draftDate, time);
    } else {
      if (!title.trim()) {
        setError('Give your event a name.');
        return;
      }
      if (editingItem) {
        updateScheduleItem(editingItem.id, { title: title.trim(), date: draftDate, time });
      } else {
        addScheduleItem({ title: title.trim(), date: draftDate, time, type: 'event' });
      }
    }

    setSelectedDate(draftDate);
    const [year, monthNumber] = draftDate.split('-').map(Number);
    setMonth(new Date(year, monthNumber - 1, 1));
    closeModal();
  }

  function confirmDelete(item: ScheduleItem) {
    setMenuItem(item);
    setConfirmItemDelete(true);
  }

  function showItemActions(item: ScheduleItem) {
    setMenuItem(item);
    setConfirmItemDelete(false);
  }

  async function toggleAlerts() {
    if (Platform.OS === 'web') {
      setNotificationError('Schedule alerts are available in the Android or iOS app.');
      return;
    }
    if (scheduleAlertsEnabled) {
      setScheduleAlertsEnabled(false);
      return;
    }
    try {
      const granted = await requestScheduleAlertPermission();
      if (!granted) {
        setNotificationError('Allow notifications in your phone settings to receive schedule alerts.');
        return;
      }
      setScheduleAlertsEnabled(true);
    } catch (caught) {
      console.error('Could not enable schedule alerts.', caught);
      setNotificationError('Schedule alerts could not be enabled. Check notification access in Settings.');
    }
  }

  async function openPreciseAlarmSettings() {
    try {
      await openExactAlarmSettings();
    } catch (caught) {
      console.error('Could not open exact alarm settings.', caught);
      setNotificationError('Open Android Settings → Apps → AIO Place → Alarms & reminders to allow exact alarms.');
    }
  }

  async function openNotificationSettings() {
    try {
      await Linking.openSettings();
    } catch (caught) {
      console.error('Could not open notification settings.', caught);
      setNotificationError('Open AIO Place in your phone settings and allow notifications.');
    }
  }

  return (
    <Page>
      <PageHeader eyebrow="PLAN" title="Schedule" subtitle="Calendar, events, and reminders." />

      <Card style={styles.alertCard}>
        <View style={styles.alertIcon}>
          <SymbolView name={{ ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }} tintColor={palette.green} size={19} />
        </View>
        <View style={styles.alertCopy}>
          <Text style={styles.alertTitle}>{scheduleAlertsEnabled ? 'Alerts on' : 'Schedule alerts'}</Text>
          <Text style={styles.alertHint}>10 min reminder + start alarm · separate alerts</Text>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: scheduleAlertsEnabled }}
          accessibilityLabel="Schedule alerts"
          onPress={toggleAlerts}
          style={[styles.switchTrack, scheduleAlertsEnabled && styles.switchTrackOn]}>
          <View style={[styles.switchKnob, scheduleAlertsEnabled && styles.switchKnobOn]} />
        </Pressable>
      </Card>
      {notificationError ? (
        <View style={styles.notificationErrorRow}>
          <Text style={styles.notificationError}>{notificationError}</Text>
          {Platform.OS !== 'web' ? (
            <Pressable onPress={openNotificationSettings} style={styles.settingsLink}>
              <Text style={styles.preciseLinkText}>Settings ↗</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {scheduleAlertsEnabled && Platform.OS === 'android' && Number(Platform.Version) >= 31 ? (
        <Pressable onPress={openPreciseAlarmSettings} style={styles.preciseLink}>
          <Text style={styles.preciseLinkText}>Set precise alarm access in Android Settings ↗</Text>
        </Pressable>
      ) : null}

      <View style={styles.layout}>
        <Card style={styles.calendarCard}>
          <View style={styles.monthHeader}>
            <View>
              <Text style={styles.calendarEyebrow}>CALENDAR</Text>
              <Text style={styles.monthTitle}>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text>
            </View>
            <View style={styles.monthControls}>
              <Pressable onPress={() => moveMonth(-1)} style={styles.monthButton} accessibilityLabel="Previous month">
                <SymbolView name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }} tintColor={palette.ink} size={17} />
              </Pressable>
              <Pressable onPress={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(dateKey(today)); }} style={styles.todayButton}>
                <Text style={styles.todayText}>Today</Text>
              </Pressable>
              <Pressable onPress={() => moveMonth(1)} style={styles.monthButton} accessibilityLabel="Next month">
                <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={palette.ink} size={17} />
              </Pressable>
            </View>
          </View>
          <View style={styles.weekHeader}>
            {weekdays.map((day) => <Text key={day} style={styles.weekday}>{day}</Text>)}
          </View>
          <View style={styles.calendarGrid}>
            {calendarDays.map((date) => {
              const key = dateKey(date);
              const inMonth = date.getMonth() === month.getMonth();
              const isSelected = selectedDate === key;
              const isToday = dateKey(today) === key;
              const markers = schedule.filter((item) => item.date === key);
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${date.toLocaleDateString()}, ${markers.length} events`}
                  accessibilityState={{ selected: isSelected }}
                  key={key}
                  onPress={() => setSelectedDate(key)}
                  style={[styles.dayCell, isSelected && styles.selectedDay]}>
                  <Text style={[styles.dayNumber, !inMonth && styles.outsideMonth, isToday && styles.todayNumber, isSelected && styles.selectedNumber]}>{date.getDate()}</Text>
                  <View style={styles.markers}>
                    {markers.slice(0, 3).map((item) => (
                      <View key={item.id} style={[styles.marker, { backgroundColor: item.type === 'deadline' ? palette.orange : palette.green }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.legend}>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: palette.green }]} /><Text style={styles.legendText}>Event</Text></View>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: palette.orange }]} /><Text style={styles.legendText}>Goal deadline</Text></View>
          </View>
        </Card>

        <Card style={styles.agendaCard}>
          <View style={styles.agendaHeader}>
            <View style={styles.agendaCopy}>
              <Text style={styles.calendarEyebrow}>AGENDA</Text>
              <Text style={styles.agendaDate}>{selectedDateText}</Text>
            </View>
            <Pressable onPress={openNewItem} style={styles.addButton} accessibilityRole="button" accessibilityLabel="Add schedule item">
              <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={palette.white} size={20} />
            </Pressable>
          </View>
          {selectedItems.length ? (
            <View style={styles.eventList}>
              {selectedItems.map((item) => (
                <View key={item.id} style={styles.eventItem}>
                  <View style={[styles.eventRail, { backgroundColor: item.type === 'deadline' ? palette.orange : palette.green }]} />
                  <Pressable
                    onPress={() => toggleScheduleItem(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.done ? 'Reopen' : 'Complete'} ${item.title}`}
                    style={styles.eventContent}>
                    <Text style={[styles.eventTime, item.done && styles.doneText]}>{displayTime(item.time)}</Text>
                    <Text style={[styles.eventTitle, item.done && styles.doneText]} numberOfLines={2}>{item.title}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => showItemActions(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`More options for ${item.title}`}
                    style={styles.itemMenu}>
                    <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }} tintColor={palette.muted} size={19} />
                  </Pressable>
                  <Pressable
                    onPress={() => toggleScheduleItem(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.done }}
                    accessibilityLabel={item.done ? 'Mark incomplete' : 'Mark complete'}
                    style={[styles.eventCheck, item.done && styles.eventCheckDone]}>
                    {item.done ? <Text style={styles.eventCheckmark}>✓</Text> : null}
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <EmptyState title="Nothing planned" body="Add an event to this day." />
          )}
        </Card>
      </View>

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.calendarEyebrow}>{editingItem ? 'EDIT ITEM' : 'NEW ITEM'}</Text>
                <Text style={styles.modalTitle}>{editingItem?.type === 'deadline' ? 'Goal deadline' : editingItem ? 'Update your event' : 'Add to your agenda'}</Text>
              </View>
              <Pressable onPress={closeModal} accessibilityLabel="Close"><Text style={styles.close}>×</Text></Pressable>
            </View>
            {editingItem?.type === 'deadline' ? (
              <Text style={styles.deadlineNote}>
                Linked to {goals.find((goal) => goal.id === editingItem.goalId)?.name ?? 'a savings goal'}.
              </Text>
            ) : !editingItem ? (
              <>
                <Text style={styles.fieldLabel}>Link a goal deadline <Text style={styles.optional}>(optional)</Text></Text>
                <View style={styles.goalOptions}>
                  <Pressable onPress={() => setLinkedGoal('')} style={[styles.goalOption, !linkedGoal && styles.selectedOption]}>
                    <Text style={[styles.goalOptionText, !linkedGoal && styles.selectedOptionText]}>Event</Text>
                  </Pressable>
                  {goals.map((goal) => (
                    <Pressable key={goal.id} onPress={() => setLinkedGoal(goal.id)} style={[styles.goalOption, linkedGoal === goal.id && styles.selectedOption]}>
                      <Text style={[styles.goalOptionText, linkedGoal === goal.id && styles.selectedOptionText]}>{goal.name}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
            {editingItem?.type !== 'deadline' && !linkedGoal ? (
              <>
                <Text style={styles.fieldLabel}>Title</Text>
                <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Review monthly budget" placeholderTextColor="#A0AAA4" style={styles.input} maxLength={70} />
              </>
            ) : null}
            <Text style={styles.fieldLabel}>Date <Text style={styles.optional}>(YYYY-MM-DD)</Text></Text>
            <TextInput value={draftDate} onChangeText={setDraftDate} placeholder="2026-12-31" style={styles.input} />
            <Text style={styles.fieldLabel}>Time</Text>
            <View style={styles.timePicker}>
              <View style={styles.timePart}>
                <Text style={styles.timePartLabel}>Hour</Text>
                <TextInput
                  accessibilityLabel="Hour"
                  value={hour}
                  onChangeText={setHour}
                  placeholder="09"
                  keyboardType="number-pad"
                  maxLength={2}
                  style={styles.timeInput}
                />
              </View>
              <Text style={styles.timeColon}>:</Text>
              <View style={styles.timePart}>
                <Text style={styles.timePartLabel}>Minute</Text>
                <TextInput
                  accessibilityLabel="Minute"
                  value={minute}
                  onChangeText={setMinute}
                  placeholder="00"
                  keyboardType="number-pad"
                  maxLength={2}
                  style={styles.timeInput}
                />
              </View>
              <View style={styles.periodChoices}>
                {(['AM', 'PM'] as const).map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: period === value }}
                    onPress={() => setPeriod(value)}
                    style={[styles.periodChoice, period === value && styles.periodChoiceSelected]}>
                    <Text style={[styles.periodText, period === value && styles.periodTextSelected]}>{value}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <ActionButton
              label={editingItem ? 'Save changes' : linkedGoal ? 'Set goal deadline' : 'Add event'}
              onPress={saveItem}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!menuItem}
        transparent
        animationType="fade"
        onRequestClose={() => { setMenuItem(null); setConfirmItemDelete(false); }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.actionCard}>
            <Text style={styles.calendarEyebrow}>{confirmItemDelete ? 'DELETE ITEM?' : 'ITEM OPTIONS'}</Text>
            <Text style={styles.modalTitle}>{menuItem?.title}</Text>
            {confirmItemDelete ? (
              <>
                <Text style={styles.deadlineNote}>
                  {menuItem?.type === 'deadline'
                    ? 'This also clears the linked goal deadline.'
                    : 'This schedule item will be permanently removed.'}
                </Text>
                <Pressable
                  onPress={() => {
                    if (menuItem) deleteScheduleItem(menuItem.id);
                    setMenuItem(null);
                    setConfirmItemDelete(false);
                  }}
                  style={styles.dangerAction}>
                  <Text style={styles.dangerActionText}>Delete item</Text>
                </Pressable>
                <ActionButton label="Keep item" onPress={() => setConfirmItemDelete(false)} secondary />
              </>
            ) : (
              <>
                <ActionButton label="Edit" onPress={() => {
                  if (menuItem) openEditItem(menuItem);
                  setMenuItem(null);
                }} />
                <Pressable onPress={() => { if (menuItem) confirmDelete(menuItem); }} style={styles.dangerAction}>
                  <Text style={styles.dangerActionText}>Delete</Text>
                </Pressable>
                <ActionButton label="Cancel" onPress={() => setMenuItem(null)} secondary />
              </>
            )}
          </View>
        </View>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  alertCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  alertIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: palette.paleGreen, alignItems: 'center', justifyContent: 'center' },
  alertCopy: { flex: 1, gap: 3 },
  alertTitle: { color: palette.ink, fontSize: 13, fontWeight: '700' },
  alertHint: { color: palette.muted, fontSize: 10, lineHeight: 15 },
  switchTrack: { width: 46, height: 27, borderRadius: 15, backgroundColor: '#D7DED9', justifyContent: 'center', padding: 3 },
  switchTrackOn: { backgroundColor: palette.green },
  switchKnob: { width: 21, height: 21, borderRadius: 11, backgroundColor: palette.white },
  switchKnobOn: { alignSelf: 'flex-end' },
  notificationErrorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: -14 },
  notificationError: { color: palette.red, fontSize: 12, flex: 1 },
  settingsLink: { paddingVertical: 3 },
  preciseLink: { alignSelf: 'flex-start', marginTop: -15, paddingVertical: 3 },
  preciseLinkText: { color: palette.green, fontSize: 11, fontWeight: '700' },
  layout: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 12 },
  calendarCard: { flexGrow: 1.5, flexBasis: 420, minWidth: 0, padding: 17, gap: 12 },
  agendaCard: { flexGrow: 1, flexBasis: 285, minWidth: 0, padding: 17, gap: 13 },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  calendarEyebrow: { color: palette.green, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  monthTitle: { color: palette.ink, fontSize: 19, fontWeight: '700', marginTop: 4 },
  monthControls: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  monthButton: { width: 33, height: 33, borderRadius: 10, backgroundColor: '#F4F6F3', alignItems: 'center', justifyContent: 'center' },
  todayButton: { paddingHorizontal: 10, height: 33, justifyContent: 'center', backgroundColor: palette.paleGreen, borderRadius: 10 },
  todayText: { color: palette.green, fontSize: 11, fontWeight: '700' },
  weekHeader: { flexDirection: 'row', marginTop: 6, marginBottom: 5 },
  weekday: { width: '14.2857%', textAlign: 'center', color: palette.muted, fontSize: 10, fontWeight: '700' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', minHeight: 48, alignItems: 'center', paddingTop: 4, borderRadius: 11 },
  selectedDay: { backgroundColor: '#E8F0EC' },
  dayNumber: { color: palette.ink, fontSize: 12, fontWeight: '600', width: 25, height: 25, textAlign: 'center', textAlignVertical: 'center', overflow: 'hidden', borderRadius: 13 },
  outsideMonth: { color: '#B9C1BC' },
  todayNumber: { color: palette.white, backgroundColor: palette.green, overflow: 'hidden' },
  selectedNumber: { color: palette.green, backgroundColor: 'transparent' },
  markers: { minHeight: 6, flexDirection: 'row', justifyContent: 'center', gap: 3, marginTop: 2 },
  marker: { width: 4, height: 4, borderRadius: 3 },
  legend: { flexDirection: 'row', gap: 16, marginTop: 3, paddingTop: 10, borderTopWidth: 1, borderTopColor: palette.line },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { color: palette.muted, fontSize: 10 },
  agendaHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  agendaCopy: { flex: 1 },
  agendaDate: { color: palette.ink, fontSize: 15, fontWeight: '700', marginTop: 4 },
  addButton: { width: 36, height: 36, borderRadius: 11, backgroundColor: palette.green, alignItems: 'center', justifyContent: 'center' },
  eventList: { gap: 3 },
  eventItem: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 7, minHeight: 54 },
  eventRail: { width: 3, alignSelf: 'stretch', borderRadius: 4 },
  eventContent: { flex: 1, gap: 3, paddingVertical: 2 },
  eventTime: { color: palette.green, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  eventTitle: { color: palette.ink, fontSize: 12, fontWeight: '700' },
  doneText: { color: '#A3ADA7', textDecorationLine: 'line-through' },
  itemMenu: { width: 30, height: 34, alignItems: 'center', justifyContent: 'center' },
  eventCheck: { width: 19, height: 19, borderRadius: 7, borderWidth: 1.5, borderColor: '#CED6D1', alignItems: 'center', justifyContent: 'center' },
  eventCheckDone: { backgroundColor: palette.green, borderColor: palette.green },
  eventCheckmark: { color: palette.white, fontSize: 11, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(27, 40, 35, .45)', justifyContent: 'center', alignItems: 'center', padding: 18 },
  modalCard: { width: '100%', maxWidth: 450, backgroundColor: palette.white, borderRadius: 21, padding: 21, gap: 11 },
  actionCard: { width: '100%', maxWidth: 360, backgroundColor: palette.white, borderRadius: 20, padding: 21, gap: 12 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  modalTitle: { color: palette.ink, fontSize: 19, fontWeight: '700', marginTop: 4 },
  close: { color: palette.muted, fontSize: 28, lineHeight: 28 },
  fieldLabel: { color: palette.ink, fontSize: 12, fontWeight: '700', marginTop: 2 },
  optional: { color: palette.muted, fontWeight: '400' },
  input: { height: 44, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 11, paddingHorizontal: 13, color: palette.ink, fontSize: 14 },
  timePicker: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  timePart: { gap: 5 },
  timePartLabel: { color: palette.muted, fontSize: 9, fontWeight: '700' },
  timeInput: { width: 58, height: 42, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 10, textAlign: 'center', color: palette.ink, fontSize: 17, fontWeight: '700', padding: 0 },
  timeColon: { color: palette.ink, fontSize: 20, fontWeight: '700', marginBottom: 9 },
  periodChoices: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 3, borderRadius: 10, backgroundColor: '#F1F4F1', marginLeft: 2 },
  periodChoice: { minWidth: 43, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  periodChoiceSelected: { backgroundColor: palette.green },
  periodText: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  periodTextSelected: { color: palette.white },
  goalOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  goalOption: { backgroundColor: '#F4F6F3', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8 },
  selectedOption: { backgroundColor: palette.paleGreen },
  goalOptionText: { color: palette.muted, fontSize: 11, fontWeight: '600' },
  selectedOptionText: { color: palette.green },
  deadlineNote: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  dangerAction: { minHeight: 42, borderRadius: 10, backgroundColor: '#FBECEB', alignItems: 'center', justifyContent: 'center' },
  dangerActionText: { color: palette.red, fontSize: 13, fontWeight: '700' },
  error: { color: palette.red, fontSize: 12 },
});
