import { useMemo, useState } from 'react'
import { z } from 'zod'
import { Search, Plus, Trash2, ShoppingBasket, ArrowLeftRight, Ruler, Database, Pencil } from 'lucide-react'
import type { Food, GroceryCategory } from '@/types'
import { useI18n } from '@/i18n/I18nProvider'
import type { TKey } from '@/i18n/en'
import { useStore } from '@/store/AppStore'
import { FOODS, nutrientsFromArray, substitutesFor } from '@/data/foods'
import { EXACT_UNITS, foodNutrients, foodUnits, getFood, matches, unitGrams } from '@/engine/foods'
import { Badge, Button, Card, CardBody, Chip, Field, Input, Modal, Notice, PageHeader, Select } from '@/components/ui'
import { MacroChips, NutritionTable, useUnitLabel } from '@/components/nutrition'
import { useToast } from '@/components/Toast'
import { uid } from '@/lib/utils'

const GROUPS = ['all', 'protein', 'grains', 'legumes', 'plant_protein', 'vegetables', 'fruit', 'dairy', 'nuts', 'fats', 'supplement', 'custom'] as const

export function FoodDetail({ food, onClose }: { food: Food | null; onClose: () => void }) {
  const { t, tr, num } = useI18n()
  const unitLabel = useUnitLabel()
  if (!food) return null
  const serving = foodNutrients(food, food.servingG)
  const subs = substitutesFor(food.id)
  return (
    <Modal open={!!food} onClose={onClose} title={tr(food.name)} wide>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <div className="mb-1 text-sm font-semibold">{t('foods.per100')}</div>
            <NutritionTable n={food.per100} />
          </div>
          <div>
            <div className="mb-1 text-sm font-semibold">{t('foods.perServing')} ({num(food.servingG)} {t('unit.g_short')}{food.servingLabel ? ` – ${tr(food.servingLabel)}` : ''})</div>
            <MacroChips n={serving} />
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold"><Ruler className="h-4 w-4" />{t('foods.householdUnits')}</div>
            <table className="w-full text-sm">
              <tbody>
                {foodUnits(food).map((u) => (
                  <tr key={u} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-1.5">1 {unitLabel(u)}</td>
                    <td className="py-1.5 text-end tabular-nums">{EXACT_UNITS.includes(u) ? '' : '≈ '}{num(unitGrams(food, u))} {t('unit.g_short')}</td>
                    <td className="py-1.5 text-end text-xs text-slate-500">{num(foodNutrients(food, unitGrams(food, u)).kcal)} {t('unit.kcal')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{t('units.approxNote')}</p>
          </div>
          {food.canadian && (
            <Notice tone="green" icon={<ShoppingBasket className="h-4 w-4" />}>
              <div className="font-medium">{t('foods.canada')}</div>
              <div>{tr(food.canadian)}</div>
            </Notice>
          )}
          {food.ingredients && <div className="text-sm"><b>{t('foods.ingredients')}:</b> {tr(food.ingredients)}</div>}
          {subs.length > 0 && (
            <div>
              <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold"><ArrowLeftRight className="h-4 w-4" />{t('foods.substitutes')}</div>
              <ul className="space-y-1.5 text-sm">
                {subs.map((s) => {
                  const to = getFood(s.to)
                  if (!to) return null
                  const a = foodNutrients(food, 100)
                  const b = foodNutrients(to, 100 * s.ratio)
                  return (
                    <li key={s.to} className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
                      <div className="font-medium">{tr(to.name)} <span className="text-xs text-slate-500">({num(100)} {t('unit.g_short')} → {num(100 * s.ratio)} {t('unit.g_short')})</span></div>
                      <div className="text-xs text-slate-500">{tr(s.reason)}</div>
                      <div className="mt-1 text-xs tabular-nums">Δ {num(b.kcal - a.kcal)} {t('unit.kcal')} · {t('macro.p')} {num(b.protein - a.protein, 1)} · {t('macro.c')} {num(b.carbs - a.carbs, 1)} · {t('macro.f')} {num(b.fat - a.fat, 1)}</div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          <div className="text-xs text-slate-500"><Database className="me-1 inline h-3 w-3" />{t('foods.source')}: {food.source}</div>
        </div>
      </div>
    </Modal>
  )
}

const customSchema = z.object({
  en: z.string().trim().min(2).max(80),
  fa: z.string().trim().max(80),
  kcal: z.number().min(0).max(900),
  protein: z.number().min(0).max(100),
  carbs: z.number().min(0).max(100),
  fat: z.number().min(0).max(100),
  fiber: z.number().min(0).max(100),
  servingG: z.number().min(1).max(2000),
})

function CustomFoodForm({ initial, onClose }: { initial?: Food; onClose: () => void }) {
  const { t } = useI18n()
  const { update } = useStore()
  const toast = useToast()
  const [v, setV] = useState({
    en: initial?.name.en ?? '', fa: initial?.name.fa ?? '', kcal: initial?.per100.kcal ?? 0, protein: initial?.per100.protein ?? 0, carbs: initial?.per100.carbs ?? 0, fat: initial?.per100.fat ?? 0, fiber: initial?.per100.fiber ?? 0, servingG: initial?.servingG ?? 100, category: (initial?.category ?? 'other') as GroceryCategory,
  })
  const [bad, setBad] = useState<string[]>([])
  const n = (k: keyof typeof v) => <Input id={`cf-${k}`} type="number" step="any" value={v[k] as number} aria-invalid={bad.includes(k)} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} />
  const save = () => {
    const r = customSchema.safeParse(v)
    const macroKcal = v.protein * 4 + v.carbs * 4 + v.fat * 9
    if (!r.success || v.protein + v.carbs + v.fat > 100) {
      setBad(r.success ? ['protein', 'carbs', 'fat'] : r.error.issues.map((i) => String(i.path[0])))
      return toast(t('foods.errCustom'), 'error')
    }
    const food: Food = {
      id: initial?.id ?? `custom_${uid().slice(0, 8)}`,
      name: { en: v.en, fa: v.fa || v.en },
      category: v.category,
      group: 'custom',
      per100: { ...nutrientsFromArray([]), kcal: v.kcal || macroKcal, protein: v.protein, carbs: v.carbs, fat: v.fat, fiber: v.fiber },
      units: { g: 1, kg: 1000 },
      defaultUnit: 'g',
      servingG: v.servingG,
      tags: ['plant'],
      source: 'User entry',
      custom: true,
    }
    update(['customFoods'], (d) => ({ ...d, customFoods: initial ? d.customFoods.map((f) => (f.id === food.id ? food : f)) : [...d.customFoods, food] }))
    toast(t('foods.customSaved'))
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={initial ? t('foods.editCustom') : t('foods.addCustom')} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={save}>{t('common.save')}</Button></>}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t('foods.nameEn')} htmlFor="cf-en"><Input id="cf-en" value={v.en} aria-invalid={bad.includes('en')} onChange={(e) => setV({ ...v, en: e.target.value })} /></Field>
        <Field label={t('foods.nameFa')} htmlFor="cf-fa"><Input id="cf-fa" dir="rtl" value={v.fa} onChange={(e) => setV({ ...v, fa: e.target.value })} /></Field>
        <Field label={`${t('macro.calories')} / 100 ${t('unit.g_short')}`} htmlFor="cf-kcal" hint={t('foods.kcalHint')}>{n('kcal')}</Field>
        <Field label={`${t('macro.protein')} (${t('unit.g_short')})`} htmlFor="cf-protein">{n('protein')}</Field>
        <Field label={`${t('macro.carbs')} (${t('unit.g_short')})`} htmlFor="cf-carbs">{n('carbs')}</Field>
        <Field label={`${t('macro.fat')} (${t('unit.g_short')})`} htmlFor="cf-fat">{n('fat')}</Field>
        <Field label={`${t('macro.fiber')} (${t('unit.g_short')})`} htmlFor="cf-fiber">{n('fiber')}</Field>
        <Field label={`${t('foods.serving')} (${t('unit.g_short')})`} htmlFor="cf-servingG">{n('servingG')}</Field>
        <Field label={t('foods.groceryCategory')} htmlFor="cf-cat" className="sm:col-span-2">
          <Select id="cf-cat" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value as GroceryCategory })}>
            {(['produce', 'meat', 'fish', 'dairy', 'grains', 'supplements', 'other'] as GroceryCategory[]).map((c) => <option key={c} value={c}>{t(`grocery.${c}` as TKey)}</option>)}
          </Select>
        </Field>
      </div>
    </Modal>
  )
}

export default function FoodsPage() {
  const { t, tr, num } = useI18n()
  const { data, update } = useStore()
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('all')
  const [detail, setDetail] = useState<Food | null>(null)
  const [form, setForm] = useState<{ initial?: Food } | null>(null)
  const all = useMemo(() => [...data.customFoods, ...FOODS], [data.customFoods])
  const list = all.filter((f) => (group === 'all' || f.group === group) && matches(q, f.name.en, f.name.fa))
  return (
    <div className="space-y-4">
      <PageHeader title={t('foods.title')} subtitle={t('foods.subtitle', { n: num(all.length) })} actions={<Button onClick={() => setForm({})}><Plus className="h-4 w-4" />{t('foods.addCustom')}</Button>} />
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('foods.searchPlaceholder')} className="h-11 ps-9" aria-label={t('common.search')} />
      </div>
      <div className="flex flex-wrap gap-2">{GROUPS.map((g) => <Chip key={g} active={group === g} onClick={() => setGroup(g)}>{t(`foodGroup.${g}` as TKey)}</Chip>)}</div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((f) => {
          const s = foodNutrients(f, f.servingG)
          return (
            <Card key={f.id} className="transition hover:-translate-y-0.5 hover:shadow-md">
              <button type="button" className="block w-full p-4 text-start" onClick={() => setDetail(f)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="font-medium">{tr(f.name)}</div>
                  {f.custom && <Badge tone="blue">{t('foods.custom')}</Badge>}
                </div>
                <div className="mt-1 text-xs text-slate-500">{num(f.per100.kcal)} {t('unit.kcal')} / 100 {t('unit.g_short')} · {t('foods.serving')} {num(f.servingG)} {t('unit.g_short')}</div>
                <MacroChips n={s} className="mt-2" />
              </button>
              {f.custom && (
                <CardBody className="flex justify-end gap-1 pt-0">
                  <Button size="sm" variant="ghost" onClick={() => setForm({ initial: f })}><Pencil className="h-4 w-4" />{t('common.edit')}</Button>
                  <Button size="sm" variant="ghost" onClick={() => update(['customFoods'], (d) => ({ ...d, customFoods: d.customFoods.filter((x) => x.id !== f.id) }))}><Trash2 className="h-4 w-4 text-rose-500" />{t('common.delete')}</Button>
                </CardBody>
              )}
            </Card>
          )
        })}
      </div>
      {!list.length && <p className="py-10 text-center text-slate-500">{t('common.noResults')}</p>}
      <FoodDetail food={detail} onClose={() => setDetail(null)} />
      {form && <CustomFoodForm initial={form.initial} onClose={() => setForm(null)} />}
    </div>
  )
}
