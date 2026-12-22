import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Task, TaskGroup, TaskPriority, useAppData } from '@/components/app-data';
import { ActionButton, AppLoading, AppStorageError, Card, EmptyState, Page, PageHeader, palette, ProgressBar, SectionTitle, useThemedStyles } from '@/components/app-ui';
import { displayScheduleTime, getScheduleTimeParts, isValidScheduleDate, ScheduleDateTimeFields, toStoredScheduleTime } from '@/components/schedule-fields';

type TaskDraft = { groupId: string; task: Task };
const priorities: TaskPriority[] = ['low', 'medium', 'high'];

function formatDueDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: year === new Date().getFullYear() ? undefined : 'numeric',
  });
}

function isOverdue(task: Task) {
  if (!task.dueDate || task.completed) return false;
  const [year, month, day] = task.dueDate.split('-').map(Number);
  const due = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
}

export default function TasksScreen() {
  const {
    taskGroups,
    addTaskGroup,
    renameTaskGroup,
    deleteTaskGroup,
    toggleTaskGroupCollapsed,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    ready,
    storageError,
    retryStorage,
  } = useAppData();
  const styles = useThemedStyles(baseStyles);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const [taskModal, setTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskDraft | null>(null);
  const [taskAction, setTaskAction] = useState<TaskDraft | null>(null);
  const [confirmTaskDelete, setConfirmTaskDelete] = useState(false);
  const [taskGroupId, setTaskGroupId] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [hasDeadline, setHasDeadline] = useState(false);
  const [dueDate, setDueDate] = useState('');
  const [dueHour, setDueHour] = useState('09');
  const [dueMinute, setDueMinute] = useState('00');
  const [duePeriod, setDuePeriod] = useState<'AM' | 'PM'>('AM');
  const [taskError, setTaskError] = useState('');
  const [groupModal, setGroupModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<TaskGroup | null>(null);
  const [groupAction, setGroupAction] = useState<TaskGroup | null>(null);
  const [confirmGroupDelete, setConfirmGroupDelete] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupError, setGroupError] = useState('');

  const allTasks = taskGroups.flatMap((group) =>
    group.tasks.map((task) => ({ group, task })),
  );
  const completedCount = allTasks.filter(({ task }) => task.completed).length;
  const searchText = query.trim().toLocaleLowerCase();
  const visibleGroups = taskGroups.map((group) => ({
    ...group,
    visibleTasks: group.tasks.filter((task) => {
      if (filter === 'open' && task.completed) return false;
      if (filter === 'done' && !task.completed) return false;
      return !searchText || task.title.toLocaleLowerCase().includes(searchText);
    }),
  })).filter((group) => group.visibleTasks.length || (!searchText && filter === 'all'));

  if (storageError) return <AppStorageError message={storageError} onRetry={retryStorage} />;
  if (!ready) return <AppLoading />;

  function openNewGroup() {
    setEditingGroup(null);
    setGroupName('');
    setGroupError('');
    setGroupModal(true);
  }

  function openEditGroup(group: TaskGroup) {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupError('');
    setGroupAction(null);
    setGroupModal(true);
  }

  function saveGroup() {
    const name = groupName.trim();
    if (!name) {
      setGroupError('Enter a name for this list.');
      return;
    }
    if (taskGroups.some((group) =>
      group.id !== editingGroup?.id && group.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    )) {
      setGroupError('A task list with that name already exists.');
      return;
    }
    if (editingGroup) renameTaskGroup(editingGroup.id, name);
    else addTaskGroup(name);
    setGroupModal(false);
  }

  function openNewTask(groupId = taskGroups[0]?.id ?? '') {
    if (!taskGroups.length) {
      openNewGroup();
      return;
    }
    setEditingTask(null);
    setTaskGroupId(groupId);
    setTaskTitle('');
    setPriority('medium');
    setHasDeadline(false);
    setDueDate('');
    setDueHour('09');
    setDueMinute('00');
    setDuePeriod('AM');
    setTaskError('');
    setTaskModal(true);
  }

  function openEditTask(draft: TaskDraft) {
    setEditingTask(draft);
    setTaskGroupId(draft.groupId);
    setTaskTitle(draft.task.title);
    setPriority(draft.task.priority);
    setHasDeadline(!!draft.task.dueDate);
    setDueDate(draft.task.dueDate ?? '');
    const timeParts = getScheduleTimeParts(draft.task.dueTime ?? '09:00');
    setDueHour(timeParts.hour);
    setDueMinute(timeParts.minute);
    setDuePeriod(timeParts.period);
    setTaskError('');
    setTaskAction(null);
    setTaskModal(true);
  }

  function closeTaskModal() {
    setTaskModal(false);
    setEditingTask(null);
    setTaskError('');
  }

  function saveTask() {
    const title = taskTitle.trim();
    if (!taskGroupId || !taskGroups.some((group) => group.id === taskGroupId)) {
      setTaskError('Choose a task list.');
      return;
    }
    if (!title) {
      setTaskError('Add a task name.');
      return;
    }
    if (hasDeadline && !dueDate) {
      setTaskError('Choose a due date or turn the deadline off.');
      return;
    }
    if (hasDeadline && !isValidScheduleDate(dueDate)) {
      setTaskError('Enter a real date in YYYY-MM-DD format.');
      return;
    }
    const dueTime = toStoredScheduleTime(dueHour, dueMinute, duePeriod);
    if (hasDeadline && !dueTime) {
      setTaskError('Enter a valid time using the hour, minute, and AM/PM controls.');
      return;
    }
    const taskDraft = {
      title,
      priority,
      dueDate: hasDeadline ? dueDate : undefined,
      dueTime: hasDeadline ? dueTime ?? undefined : undefined,
    };
    if (editingTask) {
      updateTask(editingTask.groupId, editingTask.task.id, { ...taskDraft, destinationGroupId: taskGroupId });
    } else {
      addTask(taskGroupId, taskDraft);
    }
    closeTaskModal();
  }

  return (
    <Page>
      <PageHeader eyebrow="TASKS" title="Your boards" subtitle="Break projects into clear, doable steps." />

      <Card style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.summaryLabel}>TASKS COMPLETED</Text>
            <Text style={styles.summaryValue}>{completedCount}<Text style={styles.summaryTotal}> / {allTasks.length}</Text></Text>
          </View>
          <ActionButton label="＋ New task" onPress={() => openNewTask()} compact />
        </View>
        <ProgressBar value={allTasks.length ? (completedCount / allTasks.length) * 100 : 0} />
        <View style={styles.summaryFoot}>
          <Text style={styles.summaryHint}>{taskGroups.length} {taskGroups.length === 1 ? 'list' : 'lists'}</Text>
          <Pressable onPress={openNewGroup} accessibilityRole="button" style={styles.addListButton}>
            <SymbolView name={{ ios: 'rectangle.stack.badge.plus', android: 'library_add', web: 'library_add' }} tintColor={palette.green} size={16} />
            <Text style={styles.addListText}>New list</Text>
          </Pressable>
        </View>
      </Card>

      <View style={styles.filters}>
        <View style={styles.searchBox}>
          <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} tintColor={palette.muted} size={16} />
          <TextInput
            accessibilityLabel="Search tasks"
            value={query}
            onChangeText={setQuery}
            placeholder="Find a task"
            placeholderTextColor="#89968E"
            style={styles.searchInput}
          />
          {query ? <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search"><Text style={styles.clearSearch}>×</Text></Pressable> : null}
        </View>
        <View style={styles.filterRow}>
          {([
            ['all', 'All'],
            ['open', 'To do'],
            ['done', 'Done'],
          ] as const).map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === value }}
              onPress={() => setFilter(value)}
              style={[styles.filterButton, filter === value && styles.filterButtonSelected]}>
              <Text style={[styles.filterText, filter === value && styles.filterTextSelected]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <SectionTitle
        title="Lists"
        action={<Text style={styles.listCount}>{taskGroups.length} {taskGroups.length === 1 ? 'list' : 'lists'}</Text>}
      />
      {visibleGroups.length ? (
        <View style={styles.groupList}>
          {visibleGroups.map((group) => {
            const doneCount = group.tasks.filter((task) => task.completed).length;
            const progress = group.tasks.length ? (doneCount / group.tasks.length) * 100 : 0;
            return (
              <Card key={group.id} style={styles.groupCard}>
                <View style={styles.groupHeader}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${group.collapsed ? 'Expand' : 'Collapse'} ${group.name}`}
                    onPress={() => toggleTaskGroupCollapsed(group.id)}
                    style={styles.groupHeaderMain}>
                    <SymbolView
                      name={{ ios: group.collapsed ? 'chevron.right' : 'chevron.down', android: group.collapsed ? 'chevron_right' : 'expand_more', web: group.collapsed ? 'chevron_right' : 'expand_more' }}
                      tintColor={palette.muted}
                      size={16}
                    />
                    <View style={styles.groupTitleWrap}>
                      <Text style={styles.groupTitle}>{group.name}</Text>
                      <Text style={styles.groupCount}>{doneCount}/{group.tasks.length} complete</Text>
                    </View>
                  </Pressable>
                  <Pressable onPress={() => openNewTask(group.id)} accessibilityRole="button" accessibilityLabel={`Add task to ${group.name}`} style={styles.smallIconButton}>
                    <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={palette.green} size={19} />
                  </Pressable>
                  <Pressable onPress={() => { setGroupAction(group); setConfirmGroupDelete(false); }} accessibilityRole="button" accessibilityLabel={`Options for ${group.name}`} style={styles.smallIconButton}>
                    <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }} tintColor={palette.muted} size={19} />
                  </Pressable>
                </View>
                <ProgressBar value={progress} color={group.color} />
                {!group.collapsed ? (group.visibleTasks.length ? (
                  <View style={styles.taskList}>
                    {group.visibleTasks.map((task) => {
                      const draft = { groupId: group.id, task };
                      const overdue = isOverdue(task);
                      const priorityStyle = task.priority === 'low'
                        ? styles.priority_low
                        : task.priority === 'high' ? styles.priority_high : styles.priority_medium;
                      return (
                        <View key={task.id} style={[styles.taskRow, task.completed && styles.taskRowDone]}>
                          <Pressable
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: task.completed }}
                            accessibilityLabel={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                            onPress={() => toggleTask(group.id, task.id)}
                            style={[styles.checkbox, task.completed && styles.checkboxDone]}>
                            {task.completed ? <Text style={styles.checkmark}>✓</Text> : null}
                          </Pressable>
                          <Pressable onPress={() => openEditTask(draft)} style={styles.taskCopy}>
                            <Text style={[styles.taskTitle, task.completed && styles.taskTitleDone]}>{task.title}</Text>
                            <View style={styles.taskMeta}>
                              <Text style={[styles.priority, priorityStyle]}>{task.priority}</Text>
                              {task.dueDate ? (
                                <Text style={[styles.dueText, overdue && styles.overdueText]}>
                                  {overdue ? 'Overdue · ' : ''}{formatDueDate(task.dueDate)}{task.dueTime ? ` · ${displayScheduleTime(task.dueTime)}` : ''}
                                </Text>
                              ) : null}
                            </View>
                          </Pressable>
                          <Pressable onPress={() => { setTaskAction(draft); setConfirmTaskDelete(false); }} accessibilityRole="button" accessibilityLabel={`Options for ${task.title}`} style={styles.smallIconButton}>
                            <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }} tintColor={palette.muted} size={19} />
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <EmptyState
                    title={group.tasks.length ? 'No matching tasks' : 'Start this list'}
                    body={group.tasks.length ? 'Try another filter or search.' : 'Add a task to track progress here.'}
                  />
                )) : null}
                {!group.collapsed ? (
                  <Pressable onPress={() => openNewTask(group.id)} style={styles.addTaskRow}>
                    <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={palette.green} size={17} />
                    <Text style={styles.addTaskText}>Add a task</Text>
                  </Pressable>
                ) : null}
              </Card>
            );
          })}
        </View>
      ) : (
        <Card>
          <EmptyState
            title={taskGroups.length ? 'No matching tasks' : 'Create your first list'}
            body={taskGroups.length ? 'Try another filter or search.' : 'Make a board for a project, routine, or anything you want to finish.'}
          />
          {!taskGroups.length ? <ActionButton label="Create a list" onPress={openNewGroup} /> : null}
        </Card>
      )}

      <Modal visible={taskModal} transparent animationType="fade" onRequestClose={closeTaskModal}>
        <View style={styles.modalBackdrop}>
          <ScrollView style={styles.formScroll} contentContainerStyle={styles.modalCard} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeading}>
              <View>
                <Text style={styles.eyebrow}>{editingTask ? 'EDIT TASK' : 'NEW TASK'}</Text>
                <Text style={styles.modalTitle}>{editingTask ? 'Update this step' : 'What needs doing?'}</Text>
              </View>
              <Pressable onPress={closeTaskModal} accessibilityLabel="Close"><Text style={styles.close}>×</Text></Pressable>
            </View>
            <Text style={styles.fieldLabel}>Task</Text>
            <TextInput value={taskTitle} onChangeText={setTaskTitle} placeholder="e.g. Book the appointment" placeholderTextColor="#89968E" style={styles.input} maxLength={120} autoFocus />
            <Text style={styles.fieldLabel}>List</Text>
            <View style={styles.choiceRow}>
              {taskGroups.map((group) => (
                <Pressable key={group.id} onPress={() => setTaskGroupId(group.id)} style={[styles.groupChoice, taskGroupId === group.id && styles.groupChoiceSelected]}>
                  <Text style={[styles.groupChoiceText, taskGroupId === group.id && styles.groupChoiceTextSelected]}>{group.name}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Priority</Text>
            <View style={styles.choiceRow}>
              {priorities.map((value) => (
                <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: priority === value }} onPress={() => setPriority(value)} style={[styles.priorityChoice, priority === value && styles.priorityChoiceSelected]}>
                  <Text style={[styles.priorityChoiceText, priority === value && styles.priorityChoiceTextSelected]}>{value[0].toUpperCase() + value.slice(1)}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: hasDeadline }}
              accessibilityLabel="Set a deadline for this task"
              onPress={() => setHasDeadline((enabled) => !enabled)}
              style={styles.deadlineToggle}>
              <View style={[styles.checkbox, hasDeadline && styles.checkboxDone]}>
                {hasDeadline ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>
              <View style={styles.deadlineCopy}>
                <Text style={styles.deadlineTitle}>Set a deadline</Text>
                <Text style={styles.scheduleHint}>Add this task to your calendar and reminders.</Text>
              </View>
            </Pressable>
            {hasDeadline ? (
              <ScheduleDateTimeFields
                date={dueDate}
                hour={dueHour}
                minute={dueMinute}
                period={duePeriod}
                onDateChange={setDueDate}
                onHourChange={setDueHour}
                onMinuteChange={setDueMinute}
                onPeriodChange={setDuePeriod}
              />
            ) : null}
            {taskError ? <Text style={styles.error}>{taskError}</Text> : null}
            <ActionButton label={editingTask ? 'Save task' : 'Add task'} onPress={saveTask} />
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={groupModal} transparent animationType="fade" onRequestClose={() => setGroupModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeading}>
              <View>
                <Text style={styles.eyebrow}>{editingGroup ? 'EDIT LIST' : 'NEW LIST'}</Text>
                <Text style={styles.modalTitle}>{editingGroup ? 'Rename this list' : 'Create a task list'}</Text>
              </View>
              <Pressable onPress={() => setGroupModal(false)} accessibilityLabel="Close"><Text style={styles.close}>×</Text></Pressable>
            </View>
            <Text style={styles.fieldLabel}>List name</Text>
            <TextInput value={groupName} onChangeText={setGroupName} placeholder="e.g. Home projects" placeholderTextColor="#89968E" style={styles.input} maxLength={40} autoFocus />
            {groupError ? <Text style={styles.error}>{groupError}</Text> : null}
            <ActionButton label={editingGroup ? 'Save list' : 'Create list'} onPress={saveGroup} />
          </View>
        </View>
      </Modal>

      <Modal visible={!!taskAction} transparent animationType="fade" onRequestClose={() => { setTaskAction(null); setConfirmTaskDelete(false); }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.actionCard}>
            <Text style={styles.eyebrow}>{confirmTaskDelete ? 'DELETE TASK?' : 'TASK OPTIONS'}</Text>
            <Text style={styles.modalTitle}>{taskAction?.task.title}</Text>
            {confirmTaskDelete ? (
              <>
                <Text style={styles.modalHint}>This also removes its linked calendar entry.</Text>
                <Pressable onPress={() => {
                  if (taskAction) deleteTask(taskAction.groupId, taskAction.task.id);
                  setTaskAction(null);
                  setConfirmTaskDelete(false);
                }} style={styles.dangerAction}><Text style={styles.dangerText}>Delete task</Text></Pressable>
                <ActionButton label="Keep task" onPress={() => setConfirmTaskDelete(false)} secondary />
              </>
            ) : (
              <>
                <ActionButton label="Edit task" onPress={() => { if (taskAction) openEditTask(taskAction); }} />
                <Pressable onPress={() => setConfirmTaskDelete(true)} style={styles.dangerAction}><Text style={styles.dangerText}>Delete task</Text></Pressable>
                <ActionButton label="Close" onPress={() => setTaskAction(null)} secondary />
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={!!groupAction} transparent animationType="fade" onRequestClose={() => { setGroupAction(null); setConfirmGroupDelete(false); }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.actionCard}>
            <Text style={styles.eyebrow}>{confirmGroupDelete ? 'DELETE LIST?' : 'LIST OPTIONS'}</Text>
            <Text style={styles.modalTitle}>{groupAction?.name}</Text>
            {confirmGroupDelete ? (
              <>
                <Text style={styles.modalHint}>This permanently removes all tasks in this list and their calendar entries.</Text>
                <Pressable onPress={() => {
                  if (groupAction) deleteTaskGroup(groupAction.id);
                  setGroupAction(null);
                  setConfirmGroupDelete(false);
                }} style={styles.dangerAction}><Text style={styles.dangerText}>Delete list and tasks</Text></Pressable>
                <ActionButton label="Keep list" onPress={() => setConfirmGroupDelete(false)} secondary />
              </>
            ) : (
              <>
                <ActionButton label="Rename list" onPress={() => { if (groupAction) openEditGroup(groupAction); }} />
                <Pressable onPress={() => setConfirmGroupDelete(true)} style={styles.dangerAction}><Text style={styles.dangerText}>Delete list</Text></Pressable>
                <ActionButton label="Close" onPress={() => setGroupAction(null)} secondary />
              </>
            )}
          </View>
        </View>
      </Modal>
    </Page>
  );
}

const baseStyles = StyleSheet.create({
  summaryCard: { padding: 17, gap: 12 },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  summaryLabel: { color: palette.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  summaryValue: { color: palette.ink, fontSize: 29, fontWeight: '800', marginTop: 3 },
  summaryTotal: { color: palette.muted, fontSize: 16, fontWeight: '600' },
  summaryFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryHint: { color: palette.muted, fontSize: 11 },
  addListButton: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingHorizontal: 7 },
  addListText: { color: palette.green, fontSize: 11, fontWeight: '700' },
  filters: { gap: 9 },
  searchBox: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, borderRadius: 11 },
  searchInput: { flex: 1, color: palette.ink, fontSize: 13, paddingVertical: 8 },
  clearSearch: { color: palette.muted, fontSize: 22, paddingHorizontal: 3 },
  filterRow: { flexDirection: 'row', gap: 6 },
  filterButton: { minHeight: 31, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 9, backgroundColor: '#EAF0EA' },
  filterButtonSelected: { backgroundColor: palette.green },
  filterText: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  filterTextSelected: { color: palette.white },
  listCount: { color: palette.muted, fontSize: 11 },
  groupList: { gap: 11 },
  groupCard: { padding: 15, gap: 12 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  groupHeaderMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 2 },
  groupTitleWrap: { flex: 1, gap: 2 },
  groupTitle: { color: palette.ink, fontSize: 15, fontWeight: '800' },
  groupCount: { color: palette.muted, fontSize: 10 },
  smallIconButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  taskList: { gap: 2 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 7, borderTopWidth: 1, borderTopColor: '#EDF1ED' },
  taskRowDone: { opacity: 0.83 },
  checkbox: { width: 21, height: 21, borderRadius: 7, borderWidth: 1.5, borderColor: '#C8D3CB', alignItems: 'center', justifyContent: 'center' },
  checkboxDone: { backgroundColor: palette.green, borderColor: palette.green },
  checkmark: { color: palette.white, fontSize: 12, fontWeight: '800' },
  taskCopy: { flex: 1, gap: 5, paddingVertical: 3 },
  taskTitle: { color: palette.ink, fontSize: 13, fontWeight: '600' },
  taskTitleDone: { color: palette.muted, textDecorationLine: 'line-through' },
  taskMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  priority: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, overflow: 'hidden', fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  priority_low: { color: '#63766A', backgroundColor: '#EEF2EE' },
  priority_medium: { color: '#94643B', backgroundColor: '#F8EEE3' },
  priority_high: { color: '#A44F49', backgroundColor: '#F8E9E7' },
  dueText: { color: palette.muted, fontSize: 10 },
  overdueText: { color: palette.red, fontWeight: '700' },
  addTaskRow: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#EDF1ED' },
  addTaskText: { color: palette.green, fontSize: 12, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(27, 40, 35, .45)', justifyContent: 'center', alignItems: 'center', padding: 18 },
  formScroll: { width: '100%', maxWidth: 460, maxHeight: '90%', backgroundColor: palette.white, borderRadius: 22 },
  modalCard: { width: '100%', maxWidth: 460, backgroundColor: palette.white, borderRadius: 22, padding: 21, gap: 11 },
  modalHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  eyebrow: { color: palette.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  modalTitle: { color: palette.ink, fontSize: 19, fontWeight: '800', marginTop: 4 },
  close: { color: palette.muted, fontSize: 28, lineHeight: 28 },
  fieldLabel: { color: palette.ink, fontSize: 12, fontWeight: '700', marginTop: 2 },
  input: { minHeight: 43, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 11, paddingHorizontal: 12, color: palette.ink, fontSize: 13 },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  groupChoice: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 9, backgroundColor: '#F1F4F1' },
  groupChoiceSelected: { backgroundColor: palette.paleGreen },
  groupChoiceText: { color: palette.muted, fontSize: 11, fontWeight: '600' },
  groupChoiceTextSelected: { color: palette.green },
  priorityChoice: { minWidth: 74, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 9, backgroundColor: '#F1F4F1' },
  priorityChoiceSelected: { backgroundColor: palette.paleGreen },
  priorityChoiceText: { color: palette.muted, fontSize: 11, fontWeight: '600' },
  priorityChoiceTextSelected: { color: palette.green, fontWeight: '800' },
  scheduleHint: { color: palette.muted, fontSize: 10, lineHeight: 15 },
  deadlineToggle: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 4 },
  deadlineCopy: { flex: 1, gap: 2 },
  deadlineTitle: { color: palette.ink, fontSize: 12, fontWeight: '700' },
  error: { color: palette.red, fontSize: 11 },
  actionCard: { width: '100%', maxWidth: 370, backgroundColor: palette.white, borderRadius: 20, padding: 21, gap: 12 },
  modalHint: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  dangerAction: { minHeight: 42, borderRadius: 10, backgroundColor: '#FBECEB', alignItems: 'center', justifyContent: 'center' },
  dangerText: { color: palette.red, fontSize: 12, fontWeight: '700' },
});
