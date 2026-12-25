/** [input, output, cacheWrite, cacheRead, messages] */
export type Counts = [number, number, number, number, number]

export type Stats = {
  /** Local date the scan ran, YYYY-MM-DD */
  today: string
  /** day (YYYY-MM-DD) -> model -> counts */
  days: Record<string, Record<string, Counts>>
  files: number
  /** This session's usage per model (its transcript and its subagents'), null when unknown */
  session: Record<string, Counts> | null
  scannedAt: number
}

/** Interface strings of one language; `{name}` marks a placeholder. */
export type Strings = {
  title: string
  cmdDescription: string
  today: string
  week: string
  month: string
  halfYear: string
  year: string
  thisSession: string
  sessionShort: string
  scanning: string
  scanError: string
  error: string
  statusLine: string
  paneOpened: string
  cmdHeader: string
  loading: string
  updated: string
  refresh: string
  activity: string
  activitySub: string
  legendNone: string
  legendUpTo: string
  legendOver: string
  legendMore: string
  activeSummary: string
  noActivity: string
  heatAlt: string
  modelsTitle: string
  periodHint: string
  keysHint: string
  noData: string
  formulaDesktop: string
  formulaTerminal: string
  colPeriod: string
  colTotal: string
  colInput: string
  colOutput: string
  colCache: string
  colModel: string
  colShare: string
  cardSub: string
  cardHint: string
  dayTip: string
  dayTipNone: string
  modelSub: string
  modelTip: string
}

export type Dict = Strings & {
  /** 12 short month names, January first */
  months: string[]
  /** 7 short weekday names, Sunday first */
  weekdays: string[]
}

/** The language the pane speaks and its strings. */
export type Lang = {
  /** BCP 47 code: en, ru, uk, or one the model named */
  code: string
  dict: Dict
}

declare module 'claude-code' {
  interface PluginState {
    'token-stats': {
      stats: Shaped<Stats | null>
      period: number
      status: string
      lang: Shaped<Lang | null>
    }
  }
}
