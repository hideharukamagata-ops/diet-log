import { toDateKey } from './date'
import { db } from './db'
import type { ProfileInput } from './profileForm'
import type { Profile } from './types'

/** プロフィールを読む。未登録なら null */
export async function getProfile(): Promise<Profile | null> {
  return (await db.profile.get('me')) ?? null
}

/**
 * 初回設定の内容を保存する。
 * 入力した「今の体重」は、今日の体重の記録としても保存する。
 */
export async function saveInitialProfile(input: ProfileInput, now: Date = new Date()) {
  const ts = now.getTime()
  await db.transaction('rw', db.profile, db.weights, db.settings, async () => {
    await db.profile.put({
      id: 'me',
      heightCm: input.heightCm,
      sex: input.sex,
      birthYear: input.birthYear,
      birthMonth: input.birthMonth,
      activityLevel: input.activityLevel,
      goalWeightKg: input.goalWeightKg,
      weeklyPacePercent: input.weeklyPacePercent,
      createdAt: ts,
      updatedAt: ts,
    })
    await db.weights.put({
      date: toDateKey(now),
      weightKg: input.currentWeightKg,
      createdAt: ts,
      updatedAt: ts,
    })
    await db.settings.put({ key: 'firstUsedAt', value: ts })
  })
}

/**
 * 設定画面で目標・プロフィールを変更する。
 * 体重の記録がひとつもないときだけ、入力した「今の体重」を今日の記録として保存する
 * （記録があるときは 7日平均を表示するだけで、書き換えない）。
 */
export async function updateProfile(
  input: ProfileInput,
  options: { saveTodayWeight: boolean },
  now: Date = new Date(),
) {
  const ts = now.getTime()
  await db.transaction('rw', db.profile, db.weights, async () => {
    const existing = await db.profile.get('me')
    await db.profile.put({
      id: 'me',
      heightCm: input.heightCm,
      sex: input.sex,
      birthYear: input.birthYear,
      birthMonth: input.birthMonth,
      activityLevel: input.activityLevel,
      goalWeightKg: input.goalWeightKg,
      weeklyPacePercent: input.weeklyPacePercent,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    })
    if (options.saveTodayWeight) {
      const date = toDateKey(now)
      const today = await db.weights.get(date)
      await db.weights.put({
        date,
        weightKg: input.currentWeightKg,
        createdAt: today?.createdAt ?? ts,
        updatedAt: ts,
      })
    }
  })
}
