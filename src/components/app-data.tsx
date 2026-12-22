import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { setActiveTheme, ThemePreset } from '@/components/app-theme';

export type DashboardSection = 'stats' | 'pinnedFund' | 'agenda' | 'funds' | 'tasks' | 'notes';
export type DashboardLayout = 'detailed' | 'compact';

const dashboardSections: DashboardSection[] = ['stats', 'pinnedFund', 'agenda', 'funds', 'tasks', 'notes'];

export type FundGoal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  color: string;
  icon?: GoalIconId;
  groupId?: string;
  pinned: boolean;
  deadline?: string;
};

export type GoalIconId =
  | 'target'
  | 'home'
  | 'devices'
  | 'laptop'
  | 'flight'
  | 'car'
  | 'school'
  | 'health'
  | 'shopping'
  | 'savings';

export type GoalGroup = {
  id: string;
  name: string;
  collapsed: boolean;
};

export type TaskPriority = 'low' | 'medium' | 'high';

export type Task = {
  id: string;
  title: string;
  completed: boolean;
  priority: TaskPriority;
  dueDate?: string;
  dueTime?: string;
};

export type TaskGroup = {
  id: string;
  name: string;
  color: string;
  collapsed: boolean;
  tasks: Task[];
};

export type Note = {
  id: string;
  title: string;
  body: string;
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
  scheduledDate?: string;
  scheduledTime?: string;
};

export type ScheduleItem = {
  id: string;
  title: string;
  date: string;
  time: string;
  type: 'event' | 'deadline' | 'task' | 'note';
  goalId?: string;
  taskId?: string;
  taskGroupId?: string;
  noteId?: string;
  done: boolean;
};

type AppState = {
  goals: FundGoal[];
  goalGroups: GoalGroup[];
  taskGroups: TaskGroup[];
  notes: Note[];
  schedule: ScheduleItem[];
  scheduleAlertsEnabled: boolean;
  theme: ThemePreset;
  dashboardLayout: DashboardLayout;
  dashboardOrder: DashboardSection[];
  hiddenDashboardSections: DashboardSection[];
};

type AppData = AppState & {
  ready: boolean;
  storageError: string | null;
  notificationError: string | null;
  retryStorage: () => void;
  setNotificationError: (message: string | null) => void;
  setScheduleAlertsEnabled: (enabled: boolean) => void;
  setTheme: (theme: ThemePreset) => void;
  setDashboardLayout: (layout: DashboardLayout) => void;
  moveDashboardSection: (section: DashboardSection, direction: 'up' | 'down') => void;
  toggleDashboardSection: (section: DashboardSection) => void;
  addGoal: (goal: Omit<FundGoal, 'id' | 'saved' | 'pinned'>) => void;
  updateGoal: (goalId: string, updates: Partial<Pick<FundGoal, 'name' | 'target' | 'color' | 'icon' | 'groupId' | 'deadline'>>) => void;
  deleteGoal: (goalId: string) => void;
  addGoalGroup: (name: string) => void;
  renameGoalGroup: (groupId: string, name: string) => void;
  toggleGoalGroupCollapsed: (groupId: string) => void;
  deleteGoalGroup: (groupId: string) => void;
  addTaskGroup: (name: string) => void;
  renameTaskGroup: (groupId: string, name: string) => void;
  deleteTaskGroup: (groupId: string) => void;
  toggleTaskGroupCollapsed: (groupId: string) => void;
  addTask: (groupId: string, task: Omit<Task, 'id' | 'completed'>) => void;
  updateTask: (groupId: string, taskId: string, updates: Partial<Pick<Task, 'title' | 'priority' | 'dueDate' | 'dueTime'>> & { destinationGroupId?: string }) => void;
  deleteTask: (groupId: string, taskId: string) => void;
  toggleTask: (groupId: string, taskId: string) => void;
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt' | 'pinned'>) => void;
  updateNote: (noteId: string, updates: Partial<Pick<Note, 'title' | 'body' | 'pinned' | 'scheduledDate' | 'scheduledTime'>>) => void;
  deleteNote: (noteId: string) => void;
  addContribution: (goalId: string, amount: number) => void;
  adjustGoalBalance: (goalId: string, amount: number) => void;
  togglePinned: (goalId: string) => void;
  updateGoalDeadline: (goalId: string, deadline: string, time: string) => void;
  addScheduleItem: (item: Omit<ScheduleItem, 'id' | 'done'>) => void;
  updateScheduleItem: (itemId: string, updates: Partial<Pick<ScheduleItem, 'title' | 'date' | 'time'>>) => void;
  deleteScheduleItem: (itemId: string) => void;
  toggleScheduleItem: (itemId: string) => void;
};

// Keep this key stable so existing installs retain their saved data after the rename.
const STORAGE_KEY = 'daymark.app-state.v1';
const today = new Date();
const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const initialState: AppState = {
  scheduleAlertsEnabled: false,
  theme: 'light',
  dashboardLayout: 'detailed',
  dashboardOrder: dashboardSections,
  hiddenDashboardSections: [],
  goalGroups: [],
  taskGroups: [],
  notes: [],
  goals: [
    { id: 'emergency', name: 'Emergency fund', target: 8000, saved: 4250, color: '#286B58', icon: 'savings', pinned: true, deadline: '2027-06-30' },
    { id: 'travel', name: 'Summer in Japan', target: 3200, saved: 1860, color: '#D3945C', icon: 'flight', pinned: false },
    { id: 'home', name: 'New home setup', target: 5000, saved: 950, color: '#7886A6', icon: 'home', pinned: false },
  ],
  schedule: [
    { id: 'budget-checkin', title: 'Review your weekly budget', date: todayKey, time: '09:30', type: 'event', done: false },
    { id: 'savings-checkin', title: 'Set aside savings for the month', date: todayKey, time: '15:00', type: 'event', done: false },
    { id: 'emergency-deadline', title: 'Emergency fund deadline', date: '2027-06-30', time: '12:00', type: 'deadline', goalId: 'emergency', done: false },
  ],
};

function syncTaskSchedule(current: AppState, group: TaskGroup, task: Task): AppState {
  const id = `task-${task.id}`;
  const schedule = current.schedule.filter((item) => item.id !== id);
  if (task.dueDate && task.dueTime) {
    schedule.push({
      id,
      title: task.title,
      date: task.dueDate,
      time: task.dueTime,
      type: 'task',
      taskId: task.id,
      taskGroupId: group.id,
      done: task.completed,
    });
  }
  return { ...current, schedule };
}

function syncNoteSchedule(current: AppState, note: Note): AppState {
  const id = `note-${note.id}`;
  const schedule = current.schedule.filter((item) => item.id !== id);
  if (note.scheduledDate && note.scheduledTime) {
    schedule.push({
      id,
      title: note.title,
      date: note.scheduledDate,
      time: note.scheduledTime,
      type: 'note',
      noteId: note.id,
      done: false,
    });
  }
  return { ...current, schedule };
}

function updateGoalState(
  current: AppState,
  goalId: string,
  updates: Partial<Pick<FundGoal, 'name' | 'target' | 'color' | 'icon' | 'groupId' | 'deadline'>>,
  deadlineTime?: string,
): AppState {
  const goal = current.goals.find((item) => item.id === goalId);
  if (!goal) return current;

  const updatedGoal = { ...goal, ...updates };
  const updatesDeadline = Object.prototype.hasOwnProperty.call(updates, 'deadline');
  let schedule = current.schedule;

  if (updatesDeadline) {
    const linkedDeadlines = schedule.filter((item) => item.type === 'deadline' && item.goalId === goalId);
    schedule = schedule.filter((item) => item.type !== 'deadline' || item.goalId !== goalId);
    if (updatedGoal.deadline) {
      const existing = linkedDeadlines[0];
      schedule = [
        ...schedule,
        {
          id: existing?.id ?? `${goalId}-deadline`,
          title: `${updatedGoal.name} deadline`,
          date: updatedGoal.deadline,
          time: deadlineTime ?? existing?.time ?? '12:00',
          type: 'deadline',
          goalId,
          done: existing?.done ?? false,
        },
      ];
    }
  } else if (updates.name !== undefined) {
    schedule = schedule.map((item) =>
      item.type === 'deadline' && item.goalId === goalId
        ? { ...item, title: `${updatedGoal.name} deadline` }
        : item,
    );
  }

  return {
    ...current,
    goals: current.goals.map((item) => item.id === goalId ? updatedGoal : item),
    schedule,
  };
}

function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppState>;
  return (
    Array.isArray(candidate.goals) &&
    candidate.goals.every((goal) =>
      !!goal &&
      typeof goal.id === 'string' &&
      typeof goal.name === 'string' &&
      Number.isFinite(goal.target) && goal.target > 0 &&
      Number.isFinite(goal.saved) && goal.saved >= 0 &&
      typeof goal.color === 'string' &&
      (goal.icon === undefined || ['target', 'home', 'devices', 'laptop', 'flight', 'car', 'school', 'health', 'shopping', 'savings'].includes(goal.icon)) &&
      (goal.groupId === undefined || typeof goal.groupId === 'string') &&
      typeof goal.pinned === 'boolean',
    ) &&
    (candidate.goalGroups === undefined ||
      (Array.isArray(candidate.goalGroups) &&
        candidate.goalGroups.every((group) =>
          !!group &&
          typeof group.id === 'string' &&
          typeof group.name === 'string' &&
          (group.collapsed === undefined || typeof group.collapsed === 'boolean'),
        ))) &&
    (candidate.taskGroups === undefined ||
      (Array.isArray(candidate.taskGroups) &&
        candidate.taskGroups.every((group) =>
          !!group &&
          typeof group.id === 'string' &&
          typeof group.name === 'string' &&
          typeof group.color === 'string' &&
          typeof group.collapsed === 'boolean' &&
          Array.isArray(group.tasks) &&
          group.tasks.every((task) =>
            !!task &&
            typeof task.id === 'string' &&
            typeof task.title === 'string' &&
            typeof task.completed === 'boolean' &&
            (task.priority === 'low' || task.priority === 'medium' || task.priority === 'high') &&
            (task.dueDate === undefined || typeof task.dueDate === 'string') &&
            (task.dueTime === undefined || typeof task.dueTime === 'string'),
          ),
        ))) &&
    (candidate.notes === undefined ||
      (Array.isArray(candidate.notes) &&
        candidate.notes.every((note) =>
          !!note &&
          typeof note.id === 'string' &&
          typeof note.title === 'string' &&
          typeof note.body === 'string' &&
          Number.isFinite(note.createdAt) &&
          Number.isFinite(note.updatedAt) &&
          typeof note.pinned === 'boolean' &&
          (note.scheduledDate === undefined || typeof note.scheduledDate === 'string') &&
          (note.scheduledTime === undefined || typeof note.scheduledTime === 'string'),
        ))) &&
    Array.isArray(candidate.schedule) &&
    candidate.schedule.every((item) =>
      !!item &&
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.date === 'string' &&
      typeof item.time === 'string' &&
      (item.type === 'event' || item.type === 'deadline' || item.type === 'task' || item.type === 'note') &&
      typeof item.done === 'boolean',
    ) &&
    (candidate.scheduleAlertsEnabled === undefined || typeof candidate.scheduleAlertsEnabled === 'boolean') &&
    (candidate.theme === undefined || candidate.theme === 'light' || candidate.theme === 'soft-dark' || candidate.theme === 'dark') &&
    (candidate.dashboardLayout === undefined || candidate.dashboardLayout === 'detailed' || candidate.dashboardLayout === 'compact') &&
    (candidate.dashboardOrder === undefined ||
      (Array.isArray(candidate.dashboardOrder) &&
        candidate.dashboardOrder.every((section) => dashboardSections.includes(section)) &&
        new Set(candidate.dashboardOrder).size === candidate.dashboardOrder.length)) &&
    (candidate.hiddenDashboardSections === undefined ||
      (Array.isArray(candidate.hiddenDashboardSections) &&
        candidate.hiddenDashboardSections.every((section) => dashboardSections.includes(section))))
  );
}

const AppDataContext = createContext<AppData | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [ready, setReady] = useState(false);
  const [canPersist, setCanPersist] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        if (stored) {
          const parsed: unknown = JSON.parse(stored);
          if (!isAppState(parsed)) throw new Error('Saved AIO Place data has an invalid shape.');
          const savedOrder = parsed.dashboardOrder ?? dashboardSections;
          setActiveTheme(parsed.theme ?? 'light');
          setState({
            goals: parsed.goals.map((goal) => ({ ...goal, icon: goal.icon ?? 'target' })),
            goalGroups: parsed.goalGroups ?? [],
            taskGroups: parsed.taskGroups ?? [],
            notes: parsed.notes ?? [],
            schedule: parsed.schedule,
            scheduleAlertsEnabled: parsed.scheduleAlertsEnabled ?? false,
            theme: parsed.theme ?? 'light',
            dashboardLayout: parsed.dashboardLayout ?? 'detailed',
            dashboardOrder: [...savedOrder, ...dashboardSections.filter((section) => !savedOrder.includes(section))],
            hiddenDashboardSections: parsed.hiddenDashboardSections ?? [],
          });
        }
        setCanPersist(true);
      })
      .catch((error: unknown) => {
        console.error('Could not load saved AIO Place data.', error);
        if (active) setStorageError('Your saved data could not be read, so it has been left untouched.');
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (!ready || !canPersist) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch((error: unknown) => {
      console.error('Could not save AIO Place data.', error);
      setStorageError('Your latest changes could not be saved. They are still open in this session.');
    });
  }, [canPersist, ready, state]);

  const value = useMemo<AppData>(
    () => ({
      ...state,
      ready,
      storageError,
      notificationError,
      setNotificationError,
      setScheduleAlertsEnabled: (enabled) => {
        setNotificationError(null);
        setState((current) => ({ ...current, scheduleAlertsEnabled: enabled }));
      },
      setTheme: (theme) => {
        setActiveTheme(theme);
        setState((current) => ({ ...current, theme }));
      },
      setDashboardLayout: (dashboardLayout) =>
        setState((current) => ({ ...current, dashboardLayout })),
      moveDashboardSection: (section, direction) =>
        setState((current) => {
          const order = [...current.dashboardOrder];
          const index = order.indexOf(section);
          const destination = direction === 'up' ? index - 1 : index + 1;
          if (index < 0 || destination < 0 || destination >= order.length) return current;
          [order[index], order[destination]] = [order[destination], order[index]];
          return { ...current, dashboardOrder: order };
        }),
      toggleDashboardSection: (section) =>
        setState((current) => ({
          ...current,
          hiddenDashboardSections: current.hiddenDashboardSections.includes(section)
            ? current.hiddenDashboardSections.filter((item) => item !== section)
            : [...current.hiddenDashboardSections, section],
        })),
      retryStorage: () => {
        if (!canPersist) {
          setReady(false);
          setStorageError(null);
          setLoadAttempt((attempt) => attempt + 1);
          return;
        }
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state))
          .then(() => setStorageError(null))
          .catch((error: unknown) => {
            console.error('Could not save AIO Place data after retry.', error);
            setStorageError('Your latest changes could not be saved. They are still open in this session.');
          });
      },
      addGoal: (goal) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setState((current) => {
          return {
            ...current,
            goals: [
              ...current.goals,
              { ...goal, id, saved: 0, pinned: current.goals.length === 0 },
            ],
            schedule: goal.deadline
              ? [
                  ...current.schedule,
                  {
                    id: `${id}-deadline`,
                    title: `${goal.name} deadline`,
                    date: goal.deadline,
                    time: '12:00',
                    type: 'deadline',
                    goalId: id,
                    done: false,
                  },
                ]
              : current.schedule,
          };
        });
      },
      updateGoal: (goalId, updates) =>
        setState((current) => updateGoalState(current, goalId, updates)),
      deleteGoal: (goalId) =>
        setState((current) => {
          const remainingGoals = current.goals.filter((goal) => goal.id !== goalId);
          const removedGoal = current.goals.find((goal) => goal.id === goalId);
          if (!removedGoal) return current;
          const goals = removedGoal.pinned
            ? remainingGoals.map((goal, index) => index === 0 ? { ...goal, pinned: true } : goal)
            : remainingGoals;
          return {
            ...current,
            goals,
            schedule: current.schedule.filter((item) => item.goalId !== goalId),
          };
        }),
      addGoalGroup: (name) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setState((current) => ({
          ...current,
          goalGroups: [...current.goalGroups, { id, name, collapsed: false }],
        }));
      },
      renameGoalGroup: (groupId, name) =>
        setState((current) => ({
          ...current,
          goalGroups: current.goalGroups.map((group) =>
            group.id === groupId ? { ...group, name } : group,
          ),
        })),
      toggleGoalGroupCollapsed: (groupId) =>
        setState((current) => ({
          ...current,
          goalGroups: current.goalGroups.map((group) =>
            group.id === groupId ? { ...group, collapsed: !group.collapsed } : group,
          ),
        })),
      deleteGoalGroup: (groupId) =>
        setState((current) => ({
          ...current,
          goalGroups: current.goalGroups.filter((group) => group.id !== groupId),
          goals: current.goals.map((goal) =>
            goal.groupId === groupId ? { ...goal, groupId: undefined } : goal,
          ),
        })),
      addTaskGroup: (name) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setState((current) => ({
          ...current,
          taskGroups: [
            ...current.taskGroups,
            { id, name, color: '#126343', collapsed: false, tasks: [] },
          ],
        }));
      },
      renameTaskGroup: (groupId, name) =>
        setState((current) => ({
          ...current,
          taskGroups: current.taskGroups.map((group) =>
            group.id === groupId ? { ...group, name } : group,
          ),
        })),
      deleteTaskGroup: (groupId) =>
        setState((current) => ({
          ...current,
          taskGroups: current.taskGroups.filter((group) => group.id !== groupId),
          schedule: current.schedule.filter((item) => item.taskGroupId !== groupId),
        })),
      toggleTaskGroupCollapsed: (groupId) =>
        setState((current) => ({
          ...current,
          taskGroups: current.taskGroups.map((group) =>
            group.id === groupId ? { ...group, collapsed: !group.collapsed } : group,
          ),
        })),
      addTask: (groupId, draft) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setState((current) => {
          const task: Task = { ...draft, id, completed: false };
          const group = current.taskGroups.find((item) => item.id === groupId);
          if (!group) return current;
          const updatedGroup = { ...group, tasks: [...group.tasks, task] };
          const taskGroups = current.taskGroups.map((item) =>
            item.id === groupId ? updatedGroup : item,
          );
          return syncTaskSchedule({ ...current, taskGroups }, updatedGroup, task);
        });
      },
      updateTask: (groupId, taskId, updates) =>
        setState((current) => {
          const group = current.taskGroups.find((item) => item.id === groupId);
          const task = group?.tasks.find((item) => item.id === taskId);
          if (!group || !task) return current;
          const { destinationGroupId, ...taskUpdates } = updates;
          const destination = current.taskGroups.find((item) => item.id === (destinationGroupId ?? groupId));
          if (!destination) return current;
          const updatedTask = { ...task, ...taskUpdates };
          const taskGroups = current.taskGroups.map((item) => {
            if (item.id === groupId && item.id === destination.id) {
              return { ...item, tasks: item.tasks.map((entry) => entry.id === taskId ? updatedTask : entry) };
            }
            if (item.id === groupId) {
              return { ...item, tasks: item.tasks.filter((entry) => entry.id !== taskId) };
            }
            if (item.id === destination.id) {
              return { ...item, tasks: [...item.tasks, updatedTask] };
            }
            return item;
          });
          const updatedDestination = taskGroups.find((item) => item.id === destination.id);
          return updatedDestination
            ? syncTaskSchedule({ ...current, taskGroups }, updatedDestination, updatedTask)
            : current;
        }),
      deleteTask: (groupId, taskId) =>
        setState((current) => ({
          ...current,
          taskGroups: current.taskGroups.map((group) =>
            group.id === groupId
              ? { ...group, tasks: group.tasks.filter((task) => task.id !== taskId) }
              : group,
          ),
          schedule: current.schedule.filter((item) => item.taskId !== taskId),
        })),
      toggleTask: (groupId, taskId) =>
        setState((current) => {
          const group = current.taskGroups.find((item) => item.id === groupId);
          const task = group?.tasks.find((item) => item.id === taskId);
          if (!group || !task) return current;
          const updatedTask = { ...task, completed: !task.completed };
          const updatedGroup = {
            ...group,
            tasks: group.tasks.map((item) => item.id === taskId ? updatedTask : item),
          };
          const taskGroups = current.taskGroups.map((item) =>
            item.id === groupId ? updatedGroup : item,
          );
          return syncTaskSchedule({ ...current, taskGroups }, updatedGroup, updatedTask);
        }),
      addNote: (draft) => {
        const now = Date.now();
        const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;
        setState((current) => {
          const note: Note = { ...draft, id, createdAt: now, updatedAt: now, pinned: false };
          return syncNoteSchedule({ ...current, notes: [...current.notes, note] }, note);
        });
      },
      updateNote: (noteId, updates) =>
        setState((current) => {
          const note = current.notes.find((item) => item.id === noteId);
          if (!note) return current;
          const updatedNote = { ...note, ...updates, updatedAt: Date.now() };
          const notes = current.notes.map((item) => item.id === noteId ? updatedNote : item);
          return syncNoteSchedule({ ...current, notes }, updatedNote);
        }),
      deleteNote: (noteId) =>
        setState((current) => ({
          ...current,
          notes: current.notes.filter((note) => note.id !== noteId),
          schedule: current.schedule.filter((item) => item.noteId !== noteId),
        })),
      addContribution: (goalId, amount) =>
        setState((current) => ({
          ...current,
          goals: current.goals.map((goal) =>
            goal.id === goalId ? { ...goal, saved: goal.saved + amount } : goal,
          ),
        })),
      adjustGoalBalance: (goalId, amount) =>
        setState((current) => {
          const goal = current.goals.find((item) => item.id === goalId);
          if (!goal || !Number.isFinite(amount) || amount === 0 || goal.saved + amount < 0) return current;
          return {
            ...current,
            goals: current.goals.map((item) =>
              item.id === goalId ? { ...item, saved: item.saved + amount } : item,
            ),
          };
        }),
      togglePinned: (goalId) =>
        setState((current) => ({
          ...current,
          goals: current.goals.map((goal) => ({ ...goal, pinned: goal.id === goalId })),
        })),
      updateGoalDeadline: (goalId, deadline, time) =>
        setState((current) => updateGoalState(current, goalId, { deadline }, time)),
      addScheduleItem: (item) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setState((current) => ({
          ...current,
          schedule: [...current.schedule, { ...item, id, done: false }],
        }));
      },
      updateScheduleItem: (itemId, updates) =>
        setState((current) => {
          const item = current.schedule.find((entry) => entry.id === itemId);
          if (!item) return current;
          if (item.type === 'task' && item.taskId && item.taskGroupId) {
            const group = current.taskGroups.find((entry) => entry.id === item.taskGroupId);
            const task = group?.tasks.find((entry) => entry.id === item.taskId);
            if (!group || !task) return current;
            const updatedTask = {
              ...task,
              ...(updates.title !== undefined ? { title: updates.title } : {}),
              ...(updates.date !== undefined ? { dueDate: updates.date } : {}),
              ...(updates.time !== undefined ? { dueTime: updates.time } : {}),
            };
            const updatedGroup = {
              ...group,
              tasks: group.tasks.map((entry) => entry.id === task.id ? updatedTask : entry),
            };
            const taskGroups = current.taskGroups.map((entry) =>
              entry.id === group.id ? updatedGroup : entry,
            );
            return syncTaskSchedule({ ...current, taskGroups }, updatedGroup, updatedTask);
          }
          if (item.type === 'note' && item.noteId) {
            const note = current.notes.find((entry) => entry.id === item.noteId);
            if (!note) return current;
            const updatedNote = {
              ...note,
              ...(updates.title !== undefined ? { title: updates.title } : {}),
              ...(updates.date !== undefined ? { scheduledDate: updates.date } : {}),
              ...(updates.time !== undefined ? { scheduledTime: updates.time } : {}),
              updatedAt: Date.now(),
            };
            const notes = current.notes.map((entry) => entry.id === note.id ? updatedNote : entry);
            return syncNoteSchedule({ ...current, notes }, updatedNote);
          }
          return {
            ...current,
            schedule: current.schedule.map((entry) =>
              entry.id === itemId ? { ...entry, ...updates } : entry,
            ),
          };
        }),
      deleteScheduleItem: (itemId) =>
        setState((current) => {
          const item = current.schedule.find((entry) => entry.id === itemId);
          if (!item) return current;
          if (item.type === 'deadline' && item.goalId) {
            return updateGoalState(
              { ...current, schedule: current.schedule.filter((entry) => entry.id !== itemId) },
              item.goalId,
              { deadline: undefined },
            );
          }
          if (item.type === 'task' && item.taskId && item.taskGroupId) {
            const group = current.taskGroups.find((entry) => entry.id === item.taskGroupId);
            if (!group) return current;
            const task = group.tasks.find((entry) => entry.id === item.taskId);
            if (!task) return current;
            return {
              ...current,
              taskGroups: current.taskGroups.map((entry) =>
                entry.id === group.id
                  ? { ...entry, tasks: entry.tasks.map((value) => value.id === task.id ? { ...value, dueDate: undefined, dueTime: undefined } : value) }
                  : entry,
              ),
              schedule: current.schedule.filter((entry) => entry.id !== itemId),
            };
          }
          if (item.type === 'note' && item.noteId) {
            return {
              ...current,
              notes: current.notes.map((note) =>
                note.id === item.noteId
                  ? { ...note, scheduledDate: undefined, scheduledTime: undefined, updatedAt: Date.now() }
                  : note,
              ),
              schedule: current.schedule.filter((entry) => entry.id !== itemId),
            };
          }
          return { ...current, schedule: current.schedule.filter((entry) => entry.id !== itemId) };
        }),
      toggleScheduleItem: (itemId) =>
        setState((current) => {
          const item = current.schedule.find((entry) => entry.id === itemId);
          if (!item || item.type === 'note') return current;
          if (item.type === 'task' && item.taskId && item.taskGroupId) {
            const group = current.taskGroups.find((entry) => entry.id === item.taskGroupId);
            const task = group?.tasks.find((entry) => entry.id === item.taskId);
            if (!group || !task) return current;
            const updatedTask = { ...task, completed: !task.completed };
            const updatedGroup = {
              ...group,
              tasks: group.tasks.map((entry) => entry.id === task.id ? updatedTask : entry),
            };
            const taskGroups = current.taskGroups.map((entry) =>
              entry.id === group.id ? updatedGroup : entry,
            );
            return syncTaskSchedule({ ...current, taskGroups }, updatedGroup, updatedTask);
          }
          return {
            ...current,
            schedule: current.schedule.map((entry) =>
              entry.id === itemId ? { ...entry, done: !entry.done } : entry,
            ),
          };
        }),
    }),
    [canPersist, notificationError, ready, state, storageError],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) throw new Error('useAppData must be used within AppDataProvider.');
  return context;
}
