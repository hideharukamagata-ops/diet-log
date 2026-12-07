import { describe, expect, it } from 'vitest'
import {
  backupFileName,
  buildBackup,
  countBackup,
  exportReminder,
  parseBackup,
  type BackupData,
} from './backup'

const NOW = new Date(2026, 11, 7, 21, 30)

const DATA: BackupData = {
  profile: {
    id: 'me',
    heightCm: 170,
    sex: 'male',
    birthYear: 1985,
    birthMonth: 4,
    activityLevel: 'normal',
    goalWeightKg: 65,
    weeklyPacePercent: 0.5,
    createdAt: 1000,
    updatedAt: 2000,
  },
  weights: [
    { date: '2026-12-06', weightKg: 72.5, createdAt: 3000, updatedAt: 3000 },
    { date: '2026-12-07', weightKg: 72.3, createdAt: 4000, updatedAt: 4500 },
  ],
  meals: [
    { id: 1, date: '2026-12-07', mealType: 'breakfast', name: '納豆ご飯', kcal: 400, source: 'manual', createdAt: 5000 },
    { id: 3, date: '2026-12-07', mealType: 'lunch', name: '味噌汁', kcal: 60, source: 'favorite', createdAt: 6000 },
  ],
  favorites: [{ id: 2, name: '味噌汁', kcal: 60, useCount: 3, lastUsedAt: 6000, createdAt: 5500 }],
  firstUsedAt: 1000,
}

/** 書き出したファイルの中身を、一部だけ変えた文字にする */
function fileWith(change: (json: Record<string, unknown>) => void): string {
  const json = JSON.parse(JSON.stringify(buildBackup(DATA, NOW)))
  change(json)
  return JSON.stringify(json)
}

const errorOf = (text: string) => {
  const result = parseBackup(text)
  return result.ok ? null : result.error
}

describe('buildBackup / parseBackup', () => {
  it('書き出したものを読み込むと、同じデータに戻る', () => {
    const result = parseBackup(JSON.stringify(buildBackup(DATA, NOW)))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data).toEqual(DATA)
    expect(result.exportedAt.getTime()).toBe(NOW.getTime())
  })

  it('ファイルにはアプリ名・版・書き出した日時が入り、API キーは入らない', () => {
    const file = buildBackup(DATA, NOW)
    expect(file.app).toBe('taiju-memo')
    expect(file.version).toBe(1)
    expect(file.exportedAt).toBe(NOW.toISOString())
    expect(JSON.stringify(file)).not.toContain('geminiApiKey')
  })

  it('JSON でないファイル・ほかのアプリのファイルは読み込まない', () => {
    expect(errorOf('こんにちは')).toContain('書き出しファイルではない')
    expect(errorOf('{"app":"other","version":1}')).toContain('書き出しファイルではない')
    expect(errorOf('[]')).toContain('書き出しファイルではない')
  })

  it('新しい版のファイルは読み込まない', () => {
    expect(errorOf(fileWith((j) => (j.version = 2)))).toContain('新しい版')
  })

  it('壊れている所を伝える', () => {
    const text = fileWith((j) => {
      ;(j.data as BackupData).weights[1].weightKg = 'たくさん' as unknown as number
    })
    expect(errorOf(text)).toBe('ファイルの中身が壊れているため、読み込めません（体重の記録の2件目）。')
  })

  it('ありえない日付・範囲外の値は読み込まない', () => {
    expect(errorOf(fileWith((j) => ((j.data as BackupData).weights[0].date = '2026-02-30')))).toContain('体重の記録の1件目')
    expect(errorOf(fileWith((j) => ((j.data as BackupData).meals[0].kcal = 5001)))).toContain('食事の記録の1件目')
    expect(errorOf(fileWith((j) => ((j.data as BackupData).meals[0].kcal = 10.5)))).toContain('食事の記録の1件目')
    expect(errorOf(fileWith((j) => ((j.data as BackupData).meals[1].mealType = 'brunch' as never)))).toContain('食事の記録の2件目')
    expect(errorOf(fileWith((j) => ((j.data as BackupData).favorites[0].name = '  ')))).toContain('お気に入りの1件目')
  })

  it('安全ルールに合わない目標やペースは読み込まない（手で書き換えたファイル対策）', () => {
    expect(errorOf(fileWith((j) => ((j.data as BackupData).profile.goalWeightKg = 50)))).toContain('BMI 18.5')
    expect(errorOf(fileWith((j) => ((j.data as BackupData).profile.weeklyPacePercent = 2 as never)))).toContain('ペース')
  })

  it('日付や id が重なっていたら読み込まない', () => {
    const text = fileWith((j) => {
      ;(j.data as BackupData).weights[1].date = '2026-12-06'
    })
    expect(errorOf(text)).toContain('重複')
  })

  it('プロフィールがないファイルは読み込まない', () => {
    expect(errorOf(fileWith((j) => ((j.data as Record<string, unknown>).profile = null)))).toContain('目標・プロフィール')
  })

  it('知らない項目は捨てて、品名の前後の空白も取る', () => {
    const text = fileWith((j) => {
      const data = j.data as BackupData & Record<string, unknown>
      data.geminiApiKey = 'xxxx'
      ;(data.meals[0] as unknown as Record<string, unknown>).extra = true
      data.meals[0].name = ' 納豆ご飯 '
    })
    const result = parseBackup(text)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data).toEqual(DATA)
    expect(JSON.stringify(result.data)).not.toContain('xxxx')
  })

  it('使い始めた日がなくても読み込める', () => {
    const result = parseBackup(fileWith((j) => delete (j.data as Record<string, unknown>).firstUsedAt))
    expect(result.ok && result.data.firstUsedAt).toBeNull()
  })

  it('記録が0件でも読み込める', () => {
    const result = parseBackup(
      fileWith((j) => {
        const data = j.data as BackupData
        data.weights = []
        data.meals = []
        data.favorites = []
      }),
    )
    expect(result.ok && countBackup(result.data)).toEqual({ weights: 0, meals: 0, favorites: 0 })
  })
})

describe('backupFileName', () => {
  it('日付入りの名前', () => {
    expect(backupFileName(NOW)).toBe('taiju-memo-2026-12-07.json')
  })
})

describe('exportReminder', () => {
  const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime()

  it('前回の書き出しから6日なら知らせない、7日で知らせる', () => {
    expect(exportReminder(at(2026, 12, 1), at(2026, 1, 1), NOW).show).toBe(false)
    expect(exportReminder(at(2026, 11, 30), at(2026, 1, 1), NOW)).toEqual({
      show: true,
      neverExported: false,
      days: 7,
    })
  })

  it('日数は時刻ではなく日付で数える（夜に書き出して、7日後の朝でも7日）', () => {
    const morning = new Date(2026, 11, 7, 6)
    expect(exportReminder(at(2026, 11, 30, 23), null, morning).show).toBe(true)
  })

  it('一度も書き出していなければ、使い始めた日から数える', () => {
    expect(exportReminder(null, at(2026, 12, 3), NOW).show).toBe(false)
    expect(exportReminder(null, at(2026, 11, 20), NOW)).toEqual({
      show: true,
      neverExported: true,
      days: 17,
    })
  })

  it('どちらもなければ知らせない', () => {
    expect(exportReminder(null, null, NOW).show).toBe(false)
  })
})
