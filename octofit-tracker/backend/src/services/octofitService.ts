import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError('Invalid activity input', 400);
  const { userId, teamId, type, minutes } = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (!isObjectId(userId) || !isObjectId(teamId) || typeof type !== 'string' || type.trim() === '' ||
      typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError('Invalid activity input', 400);
  }
  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw httpError('User or team not found', 404);
  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError('Invalid team input', 400);
  const { name, mascot, members } = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof name !== 'string' || name.trim() === '') throw httpError('Team name is required', 400);
  if (typeof mascot !== 'string' || mascot.trim() === '') throw httpError('Team mascot is required', 400);
  let memberIds: mongoose.Types.ObjectId[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members) || !members.every(isObjectId)) throw httpError('Invalid team members', 400);
    memberIds = members.map((id) => new mongoose.Types.ObjectId(id));
  }
  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const activities = await Activity.find().lean();
  const totals = new Map<string, number>();
  for (const activity of activities) {
    const teamId = activity.team.toString();
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }
  const teams = await Team.find({ _id: { $in: [...totals.keys()] } }).lean();
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: decodeURIComponent(userEmail) });
  if (!user) throw httpError('User not found', 404);
  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const goal = user.fitnessGoal?.trim();
  const focus = goal || recentActivity?.type || '';
  const workouts = await Workout.find().lean();
  const ordered = [...workouts].sort((a, b) => {
    const aMatch = a.focus.toLowerCase() === focus.toLowerCase();
    const bMatch = b.focus.toLowerCase() === focus.toLowerCase();
    return Number(bMatch) - Number(aMatch);
  });
  const reason = recentActivity
    ? `Based on your ${recentActivity.type} activity and ${goal || 'fitness'} goal`
    : `Based on your ${goal || 'fitness'} goal`;
  return ordered.map((workout) => ({
    ...workout,
    reason: workout.focus.toLowerCase() === focus.toLowerCase() ? reason : `A ${workout.focus} workout to support your routine`,
  }));
}

export { User };
