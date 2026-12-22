import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FundGoal, GoalGroup, GoalIconId, useAppData } from '@/components/app-data';
import { ActionButton, AppLoading, AppStorageError, Card, EmptyState, formatMoney, Page, PageHeader, palette, ProgressBar, SectionTitle, useThemedStyles } from '@/components/app-ui';

const goalColors = ['#286B58', '#D3945C', '#7886A6', '#B66E76', '#839B5A'];
const goalIcons = [
  { id: 'target', label: 'Goal', ios: 'scope', android: 'track_changes', web: 'track_changes' },
  { id: 'home', label: 'Home', ios: 'house.fill', android: 'home', web: 'home' },
  { id: 'devices', label: 'Gadgets', ios: 'iphone.gen3', android: 'devices', web: 'devices' },
  { id: 'laptop', label: 'Tech', ios: 'laptopcomputer', android: 'laptop_chromebook', web: 'laptop_chromebook' },
  { id: 'flight', label: 'Travel', ios: 'airplane', android: 'flight', web: 'flight' },
  { id: 'car', label: 'Car', ios: 'car.fill', android: 'directions_car', web: 'directions_car' },
  { id: 'school', label: 'Study', ios: 'book.fill', android: 'school', web: 'school' },
  { id: 'health', label: 'Health', ios: 'heart.fill', android: 'health_and_safety', web: 'health_and_safety' },
  { id: 'shopping', label: 'Shopping', ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' },
  { id: 'savings', label: 'Savings', ios: 'banknote.fill', android: 'savings', web: 'savings' },
] as const;

function getGoalIcon(icon?: GoalIconId) {
  return goalIcons.find((item) => item.id === icon) ?? goalIcons[0];
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
}

export default function MoneyTrackingScreen() {
  const {
    goals,
    goalGroups,
    addGoal,
    updateGoal,
    deleteGoal,
    addGoalGroup,
    renameGoalGroup,
    deleteGoalGroup,
    toggleGoalGroupCollapsed,
    addContribution,
    adjustGoalBalance,
    togglePinned,
    ready,
    storageError,
    retryStorage,
  } = useAppData();
  const styles = useThemedStyles(baseStyles);
  const [goalModal, setGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FundGoal | null>(null);
  const [goalAction, setGoalAction] = useState<FundGoal | null>(null);
  const [confirmGoalDelete, setConfirmGoalDelete] = useState(false);
  const [groupModal, setGroupModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GoalGroup | null>(null);
  const [groupAction, setGroupAction] = useState<GoalGroup | null>(null);
  const [confirmGroupDelete, setConfirmGroupDelete] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupError, setGroupError] = useState('');
  const [groupId, setGroupId] = useState('');
  const [goalIcon, setGoalIcon] = useState<GoalIconId>('target');
  const [showGroupChoices, setShowGroupChoices] = useState(false);
  const [balanceGoal, setBalanceGoal] = useState<FundGoal | null>(null);
  const [balanceAction, setBalanceAction] = useState<'add' | 'withdraw'>('add');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [selectedColor, setSelectedColor] = useState(goalColors[0]);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [showGoals, setShowGoals] = useState(true);
  const [ungroupedCollapsed, setUngroupedCollapsed] = useState(false);

  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0);
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0);
  const groupIds = new Set(goalGroups.map((group) => group.id));
  const sections = [
    ...goalGroups.map((group) => ({
      id: group.id,
      name: group.name,
      collapsed: group.collapsed,
      group,
      goals: goals.filter((goal) => goal.groupId === group.id),
    })),
    ...(goals.some((goal) => !goal.groupId || !groupIds.has(goal.groupId)) || goalGroups.length === 0
      ? [{
          id: 'ungrouped',
          name: 'Ungrouped',
          collapsed: ungroupedCollapsed,
          group: null,
          goals: goals.filter((goal) => !goal.groupId || !groupIds.has(goal.groupId)),
        }]
      : []),
  ];

  if (storageError) return <AppStorageError message={storageError} onRetry={retryStorage} />;
  if (!ready) return <AppLoading />;

  function openNewGoal() {
    setEditingGoal(null);
    setName('');
    setTarget('');
    setDeadline('');
    setSelectedColor(goalColors[0]);
    setGoalIcon('target');
    setGroupId('');
    setShowGroupChoices(false);
    setError('');
    setGoalModal(true);
  }

  function openEditGoal(goal: FundGoal) {
    setEditingGoal(goal);
    setName(goal.name);
    setTarget(String(goal.target));
    setDeadline(goal.deadline ?? '');
    setSelectedColor(goal.color);
    setGoalIcon(goal.icon ?? 'target');
    setGroupId(goal.groupId ?? '');
    setShowGroupChoices(false);
    setError('');
    setGoalModal(true);
  }

  function closeGoalModal() {
    setGoalModal(false);
    setEditingGoal(null);
    setError('');
  }

  function saveGoal() {
    const goalName = name.trim();
    const goalTarget = Number(target);
    if (!goalName || !Number.isFinite(goalTarget) || goalTarget <= 0) {
      setError('Add a name and a target greater than zero.');
      return;
    }
    if (deadline && !isValidDate(deadline)) {
      setError('Use a real date in YYYY-MM-DD format.');
      return;
    }

    if (editingGoal) {
      updateGoal(editingGoal.id, {
        name: goalName,
        target: goalTarget,
        color: selectedColor,
        icon: goalIcon,
        groupId: groupId || undefined,
        deadline: deadline || undefined,
      });
    } else {
      addGoal({
        name: goalName,
        target: goalTarget,
        color: selectedColor,
        icon: goalIcon,
        groupId: groupId || undefined,
        deadline: deadline || undefined,
      });
    }
    closeGoalModal();
  }

  function openNewGroup() {
    setEditingGroup(null);
    setGroupName('');
    setGroupError('');
    setGroupModal(true);
  }

  function openEditGroup(group: GoalGroup) {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupError('');
    setGroupModal(true);
  }

  function saveGroup() {
    const trimmedName = groupName.trim();
    if (!trimmedName) {
      setGroupError('Enter a name for this group.');
      return;
    }
    if (goalGroups.some((group) =>
      group.id !== editingGroup?.id && group.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase(),
    )) {
      setGroupError('A group with that name already exists.');
      return;
    }
    if (editingGroup) renameGoalGroup(editingGroup.id, trimmedName);
    else addGoalGroup(trimmedName);
    setGroupModal(false);
  }

  function openBalance(goal: FundGoal, action: 'add' | 'withdraw') {
    setBalanceGoal(goal);
    setBalanceAction(action);
    setAmount('');
    setError('');
  }

  function saveBalance() {
    const value = Number(amount);
    if (!balanceGoal || !Number.isFinite(value) || value <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (balanceAction === 'withdraw' && value > balanceGoal.saved) {
      setError(`You can withdraw up to ${formatMoney(balanceGoal.saved)}.`);
      return;
    }
    if (balanceAction === 'add') addContribution(balanceGoal.id, value);
    else adjustGoalBalance(balanceGoal.id, -value);
    setBalanceGoal(null);
    setError('');
  }

  function showGoalActions(goal: FundGoal) {
    setGoalAction(goal);
    setConfirmGoalDelete(false);
  }

  return (
    <Page>
      <PageHeader eyebrow="MONEY" title="Savings" subtitle="Your goals and balances." />

      <Card style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.summaryLabel}>TOTAL SAVED</Text>
            <Text style={styles.totalValue}>{formatMoney(totalSaved)}</Text>
          </View>
          <ActionButton label="＋ New goal" onPress={openNewGoal} compact />
        </View>
        <ProgressBar value={totalTarget ? (totalSaved / totalTarget) * 100 : 0} />
        <View style={styles.summaryBottom}>
          <Text style={styles.summaryFoot}>{goals.length} {goals.length === 1 ? 'goal' : 'goals'}</Text>
          <Text style={styles.summaryFoot}>of {formatMoney(totalTarget)}</Text>
        </View>
      </Card>

      <SectionTitle
        title="Goals"
        action={
          <View style={styles.sectionActions}>
            <Pressable accessibilityRole="button" onPress={openNewGroup} style={styles.addGroupButton}>
              <SymbolView name={{ ios: 'folder.badge.plus', android: 'create_new_folder', web: 'create_new_folder' }} tintColor={palette.green} size={16} />
              <Text style={styles.addGroupText}>Group</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showGoals ? 'Collapse savings goals' : 'Expand savings goals'}
              onPress={() => setShowGoals((visible) => !visible)}
              style={styles.collapseButton}>
              <Text style={styles.collapseText}>{goals.length}　{showGoals ? '⌃' : '⌄'}</Text>
            </Pressable>
          </View>
        }
      />
      {showGoals && (sections.length ? (
        <View style={styles.sections}>
          {sections.map((section) => (
            <View key={section.id} style={styles.goalSection}>
              <View style={styles.groupHeader}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${section.collapsed ? 'Expand' : 'Collapse'} ${section.name}`}
                  onPress={() => {
                    if (section.group) toggleGoalGroupCollapsed(section.group.id);
                    else setUngroupedCollapsed((collapsed) => !collapsed);
                  }}
                  style={styles.groupHeaderMain}>
                  <SymbolView
                    name={{ ios: section.collapsed ? 'chevron.right' : 'chevron.down', android: section.collapsed ? 'chevron_right' : 'expand_more', web: section.collapsed ? 'chevron_right' : 'expand_more' }}
                    tintColor={palette.muted}
                    size={16}
                  />
                  <View style={styles.groupHeadingCopy}>
                    <Text style={styles.groupTitle}>{section.name}</Text>
                    <Text style={styles.groupCount}>{section.goals.length} {section.goals.length === 1 ? 'goal' : 'goals'}</Text>
                  </View>
                </Pressable>
                {section.group ? (
                  <Pressable
                    onPress={() => { setGroupAction(section.group); setConfirmGroupDelete(false); }}
                    accessibilityRole="button"
                    accessibilityLabel={`Options for ${section.name}`}
                    style={styles.iconButton}>
                    <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }} tintColor={palette.muted} size={19} />
                  </Pressable>
                ) : null}
              </View>
              {!section.collapsed ? (section.goals.length ? (
                <View style={styles.goalGrid}>
                  {section.goals.map((goal) => {
                    const progress = Math.min(100, (goal.saved / goal.target) * 100);
                    const icon = getGoalIcon(goal.icon);
                    return (
                      <Card key={goal.id} style={styles.goalCard}>
                        <View style={styles.cardTop}>
                          <View style={[styles.goalIcon, { backgroundColor: `${goal.color}20` }]}>
                            <SymbolView name={{ ios: icon.ios, android: icon.android, web: icon.web }} tintColor={goal.color} size={20} />
                          </View>
                          <View style={styles.goalActions}>
                            <Pressable
                              onPress={() => togglePinned(goal.id)}
                              accessibilityRole="button"
                              accessibilityLabel={goal.pinned ? 'Unpin goal' : 'Pin goal'}
                              style={styles.iconButton}>
                              <SymbolView
                                name={{ ios: goal.pinned ? 'star.fill' : 'star', android: goal.pinned ? 'star' : 'star_outline', web: goal.pinned ? 'star' : 'star_outline' }}
                                tintColor={goal.pinned ? palette.orange : palette.muted}
                                size={18}
                              />
                            </Pressable>
                            <Pressable
                              onPress={() => showGoalActions(goal)}
                              accessibilityRole="button"
                              accessibilityLabel={`More options for ${goal.name}`}
                              style={styles.iconButton}>
                              <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }} tintColor={palette.muted} size={19} />
                            </Pressable>
                          </View>
                        </View>
                        <Text style={styles.goalTitle}>{goal.name}</Text>
                        <Text style={styles.goalAmount}>
                          {formatMoney(goal.saved)} <Text style={styles.goalOf}>of {formatMoney(goal.target)}</Text>
                        </Text>
                        <ProgressBar value={progress} color={goal.color} />
                        <View style={styles.progressFooter}>
                          <Text style={styles.percentText}>{Math.round(progress)}%</Text>
                          <Text style={styles.remainingText}>{formatMoney(Math.max(0, goal.target - goal.saved))} to go</Text>
                        </View>
                        {goal.deadline ? (
                          <Text style={styles.deadlineText}>
                            ◷　{new Date(`${goal.deadline}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </Text>
                        ) : null}
                        <View style={styles.balanceButtons}>
                          <View style={styles.balanceButton}>
                            <ActionButton label="＋ Add" onPress={() => openBalance(goal, 'add')} compact />
                          </View>
                          <View style={styles.balanceButton}>
                            <ActionButton label="− Withdraw" onPress={() => openBalance(goal, 'withdraw')} secondary compact />
                          </View>
                        </View>
                      </Card>
                    );
                  })}
                </View>
              ) : (
                <Text style={styles.emptyGroup}>No goals in this group yet.</Text>
              )) : null}
            </View>
          ))}
        </View>
      ) : (
        <Card><EmptyState title="No goals yet" body="Create a goal to start tracking savings." /></Card>
      ))}

      <Modal visible={goalModal} transparent animationType="fade" onRequestClose={closeGoalModal}>
        <View style={styles.modalBackdrop}>
          <ScrollView
            style={styles.goalModalScroll}
            contentContainerStyle={styles.modalCard}
            keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeading}>
              <View>
                <Text style={styles.modalEyebrow}>{editingGoal ? 'EDIT GOAL' : 'NEW GOAL'}</Text>
                <Text style={styles.modalTitle}>{editingGoal ? 'Update your goal' : 'What are you saving for?'}</Text>
              </View>
              <Pressable onPress={closeGoalModal} accessibilityLabel="Close"><Text style={styles.close}>×</Text></Pressable>
            </View>
            <Text style={styles.fieldLabel}>Name</Text>
            <TextInput value={name} onChangeText={setName} placeholder="e.g. Emergency fund" placeholderTextColor="#A0AAA4" style={styles.input} maxLength={50} />
            <Text style={styles.fieldLabel}>Target (₱)</Text>
            <TextInput value={target} onChangeText={setTarget} placeholder="100000" keyboardType="decimal-pad" style={styles.input} />
            <Text style={styles.fieldLabel}>Icon</Text>
            <View style={styles.iconChoices}>
              {goalIcons.map((icon) => (
                <Pressable
                  key={icon.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${icon.label} icon`}
                  accessibilityState={{ selected: goalIcon === icon.id }}
                  onPress={() => setGoalIcon(icon.id)}
                  style={[styles.iconChoice, goalIcon === icon.id && styles.iconChoiceSelected]}>
                  <SymbolView name={{ ios: icon.ios, android: icon.android, web: icon.web }} tintColor={goalIcon === icon.id ? palette.green : palette.muted} size={19} />
                  <Text style={[styles.iconChoiceText, goalIcon === icon.id && styles.iconChoiceTextSelected]}>{icon.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Group <Text style={styles.optional}>(optional)</Text></Text>
            <Pressable onPress={() => setShowGroupChoices((visible) => !visible)} style={styles.groupSelector}>
              <Text style={styles.groupSelectorText}>{goalGroups.find((group) => group.id === groupId)?.name ?? 'Ungrouped'}</Text>
              <SymbolView name={{ ios: showGroupChoices ? 'chevron.up' : 'chevron.down', android: showGroupChoices ? 'expand_less' : 'expand_more', web: showGroupChoices ? 'expand_less' : 'expand_more' }} tintColor={palette.muted} size={18} />
            </Pressable>
            {showGroupChoices ? (
              <View style={styles.groupChoices}>
                <Pressable onPress={() => { setGroupId(''); setShowGroupChoices(false); }} style={styles.groupChoice}>
                  <Text style={styles.groupChoiceText}>Ungrouped</Text>
                </Pressable>
                {goalGroups.map((group) => (
                  <Pressable key={group.id} onPress={() => { setGroupId(group.id); setShowGroupChoices(false); }} style={styles.groupChoice}>
                    <Text style={styles.groupChoiceText}>{group.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Text style={styles.fieldLabel}>Deadline <Text style={styles.optional}>(optional · YYYY-MM-DD)</Text></Text>
            <TextInput value={deadline} onChangeText={setDeadline} placeholder="2026-12-31" style={styles.input} />
            <Text style={styles.fieldLabel}>Color</Text>
            <View style={styles.colorRow}>
              {goalColors.map((color) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Choose goal color ${color}`}
                  accessibilityState={{ selected: selectedColor === color }}
                  key={color}
                  onPress={() => setSelectedColor(color)}
                  style={[styles.colorChoice, { backgroundColor: color }, selectedColor === color && styles.colorSelected]}
                />
              ))}
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <ActionButton label={editingGoal ? 'Save changes' : 'Create goal'} onPress={saveGoal} />
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={groupModal} transparent animationType="fade" onRequestClose={() => setGroupModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeading}>
              <View>
                <Text style={styles.modalEyebrow}>{editingGroup ? 'EDIT GROUP' : 'NEW GROUP'}</Text>
                <Text style={styles.modalTitle}>{editingGroup ? 'Rename this group' : 'Organize your goals'}</Text>
              </View>
              <Pressable onPress={() => setGroupModal(false)} accessibilityLabel="Close"><Text style={styles.close}>×</Text></Pressable>
            </View>
            <Text style={styles.fieldLabel}>Group name</Text>
            <TextInput value={groupName} onChangeText={setGroupName} placeholder="e.g. Home plans" placeholderTextColor="#A0AAA4" style={styles.input} maxLength={40} autoFocus />
            {groupError ? <Text style={styles.error}>{groupError}</Text> : null}
            <ActionButton label={editingGroup ? 'Save group' : 'Create group'} onPress={saveGroup} />
          </View>
        </View>
      </Modal>

      <Modal visible={!!balanceGoal} transparent animationType="fade" onRequestClose={() => setBalanceGoal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeading}>
              <View>
                <Text style={styles.modalEyebrow}>{balanceAction === 'add' ? 'ADD SAVINGS' : 'WITHDRAW SAVINGS'}</Text>
                <Text style={styles.modalTitle}>{balanceGoal?.name}</Text>
              </View>
              <Pressable onPress={() => setBalanceGoal(null)} accessibilityLabel="Close"><Text style={styles.close}>×</Text></Pressable>
            </View>
            {balanceAction === 'withdraw' ? (
              <Text style={styles.balanceHint}>Available: {formatMoney(balanceGoal?.saved ?? 0)}</Text>
            ) : null}
            <Text style={styles.fieldLabel}>Amount (₱)</Text>
            <TextInput value={amount} onChangeText={setAmount} placeholder="500" keyboardType="decimal-pad" style={styles.input} autoFocus />
            <View style={styles.amountChips}>
              {[500, 1000, 2500, 5000].map((value) => (
                <Pressable key={value} onPress={() => setAmount(String(value))} style={styles.amountChip}>
                  <Text style={styles.amountChipText}>{formatMoney(value)}</Text>
                </Pressable>
              ))}
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <ActionButton label={balanceAction === 'add' ? 'Add savings' : 'Withdraw'} onPress={saveBalance} />
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!goalAction}
        transparent
        animationType="fade"
        onRequestClose={() => { setGoalAction(null); setConfirmGoalDelete(false); }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.actionCard}>
            <Text style={styles.modalEyebrow}>{confirmGoalDelete ? 'DELETE GOAL?' : 'GOAL OPTIONS'}</Text>
            <Text style={styles.modalTitle}>{goalAction?.name}</Text>
            {confirmGoalDelete ? (
              <>
                <Text style={styles.actionHint}>This removes its saved balance and linked calendar deadline.</Text>
                <Pressable
                  onPress={() => {
                    if (goalAction) deleteGoal(goalAction.id);
                    setGoalAction(null);
                    setConfirmGoalDelete(false);
                  }}
                  style={styles.dangerAction}>
                  <Text style={styles.dangerActionText}>Delete goal</Text>
                </Pressable>
                <ActionButton label="Keep goal" onPress={() => setConfirmGoalDelete(false)} secondary />
              </>
            ) : (
              <>
                <ActionButton label="Edit goal" onPress={() => {
                  if (goalAction) openEditGoal(goalAction);
                  setGoalAction(null);
                }} />
                <Pressable onPress={() => setConfirmGoalDelete(true)} style={styles.dangerAction}>
                  <Text style={styles.dangerActionText}>Delete goal</Text>
                </Pressable>
                <ActionButton label="Cancel" onPress={() => setGoalAction(null)} secondary />
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!groupAction}
        transparent
        animationType="fade"
        onRequestClose={() => { setGroupAction(null); setConfirmGroupDelete(false); }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.actionCard}>
            <Text style={styles.modalEyebrow}>{confirmGroupDelete ? 'DELETE GROUP?' : 'GROUP OPTIONS'}</Text>
            <Text style={styles.modalTitle}>{groupAction?.name}</Text>
            {confirmGroupDelete ? (
              <>
                <Text style={styles.actionHint}>Goals in this group will stay saved and move to Ungrouped.</Text>
                <Pressable
                  onPress={() => {
                    if (groupAction) deleteGoalGroup(groupAction.id);
                    setGroupAction(null);
                    setConfirmGroupDelete(false);
                  }}
                  style={styles.dangerAction}>
                  <Text style={styles.dangerActionText}>Delete group</Text>
                </Pressable>
                <ActionButton label="Keep group" onPress={() => setConfirmGroupDelete(false)} secondary />
              </>
            ) : (
              <>
                <ActionButton label="Rename group" onPress={() => {
                  if (groupAction) openEditGroup(groupAction);
                  setGroupAction(null);
                }} />
                <Pressable onPress={() => setConfirmGroupDelete(true)} style={styles.dangerAction}>
                  <Text style={styles.dangerActionText}>Delete group</Text>
                </Pressable>
                <ActionButton label="Cancel" onPress={() => setGroupAction(null)} secondary />
              </>
            )}
          </View>
        </View>
      </Modal>
    </Page>
  );
}

const baseStyles = StyleSheet.create({
  summaryCard: { gap: 12, padding: 18 },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  summaryLabel: { color: palette.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  totalValue: { color: palette.ink, fontSize: 31, fontWeight: '700', marginTop: 3 },
  summaryBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryFoot: { color: palette.muted, fontSize: 12 },
  sectionActions: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  addGroupButton: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 9, backgroundColor: palette.paleGreen },
  addGroupText: { color: palette.green, fontSize: 11, fontWeight: '700' },
  collapseButton: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 9, backgroundColor: '#F4F6F3' },
  collapseText: { color: palette.muted, fontSize: 12, fontWeight: '700' },
  sections: { gap: 12 },
  goalSection: { paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: palette.line, gap: 10 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  groupHeaderMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 3 },
  groupHeadingCopy: { gap: 2 },
  groupTitle: { color: palette.ink, fontSize: 14, fontWeight: '700' },
  groupCount: { color: palette.muted, fontSize: 10 },
  emptyGroup: { color: palette.muted, fontSize: 12, paddingLeft: 26, paddingVertical: 4 },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  goalCard: { flexGrow: 1, flexBasis: 285, minWidth: 0, padding: 17, gap: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  goalActions: { flexDirection: 'row', gap: 4 },
  iconButton: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  goalTitle: { color: palette.ink, fontSize: 16, fontWeight: '700' },
  goalAmount: { color: palette.ink, fontSize: 21, fontWeight: '700', marginTop: -7 },
  goalOf: { color: palette.muted, fontSize: 12, fontWeight: '500' },
  progressFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -5 },
  percentText: { color: palette.green, fontSize: 11, fontWeight: '700' },
  remainingText: { color: palette.muted, fontSize: 11 },
  deadlineText: { color: '#9B7146', backgroundColor: palette.paleOrange, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 9, fontSize: 11, fontWeight: '600' },
  balanceButtons: { flexDirection: 'row', gap: 8, marginTop: 2 },
  balanceButton: { flex: 1 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(27, 40, 35, .45)', justifyContent: 'center', alignItems: 'center', padding: 18 },
  goalModalScroll: { width: '100%', maxWidth: 440, maxHeight: '90%', backgroundColor: palette.white, borderRadius: 22 },
  modalCard: { width: '100%', maxWidth: 440, backgroundColor: palette.white, borderRadius: 22, padding: 22, gap: 11 },
  actionCard: { width: '100%', maxWidth: 360, backgroundColor: palette.white, borderRadius: 20, padding: 21, gap: 12 },
  modalHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 3 },
  modalEyebrow: { color: palette.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 5 },
  modalTitle: { color: palette.ink, fontSize: 20, fontWeight: '700', flexShrink: 1 },
  close: { color: palette.muted, fontSize: 28, lineHeight: 28 },
  fieldLabel: { color: palette.ink, fontSize: 12, fontWeight: '700', marginTop: 2 },
  optional: { color: palette.muted, fontSize: 11, fontWeight: '400' },
  input: { height: 44, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 11, paddingHorizontal: 13, color: palette.ink, fontSize: 14 },
  iconChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  iconChoice: { flexBasis: '18%', minWidth: 58, flexGrow: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3, borderWidth: 1, borderColor: palette.line, borderRadius: 10, backgroundColor: '#FBFCFA' },
  iconChoiceSelected: { borderColor: palette.green, backgroundColor: palette.paleGreen },
  iconChoiceText: { color: palette.muted, fontSize: 9, fontWeight: '600' },
  iconChoiceTextSelected: { color: palette.green },
  groupSelector: { minHeight: 42, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 11, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  groupSelectorText: { color: palette.ink, fontSize: 13 },
  groupChoices: { marginTop: -7, borderWidth: 1, borderColor: palette.line, borderRadius: 11, overflow: 'hidden', backgroundColor: palette.white },
  groupChoice: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#EEF1EE' },
  groupChoiceText: { color: palette.ink, fontSize: 12 },
  createGroupChoice: { color: palette.green, fontSize: 12, fontWeight: '700' },
  colorRow: { flexDirection: 'row', gap: 12, paddingVertical: 2 },
  colorChoice: { width: 28, height: 28, borderRadius: 15 },
  colorSelected: { borderWidth: 3, borderColor: palette.ink },
  error: { color: palette.red, fontSize: 12 },
  balanceHint: { color: palette.muted, fontSize: 13, marginTop: -5 },
  actionHint: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  dangerAction: { minHeight: 42, borderRadius: 10, backgroundColor: '#FBECEB', alignItems: 'center', justifyContent: 'center' },
  dangerActionText: { color: palette.red, fontSize: 13, fontWeight: '700' },
  amountChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  amountChip: { paddingVertical: 7, paddingHorizontal: 10, borderRadius: 9, backgroundColor: palette.paleGreen },
  amountChipText: { color: palette.green, fontSize: 11, fontWeight: '700' },
});
