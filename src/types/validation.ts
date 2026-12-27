export interface InputRecord {
  lineNumber: number
  originalValue: string
  normalizedValue: string
}

export type Status = 'valid' | 'review' | 'invalid'
export type Kind = 'CIN' | 'LLPIN' | 'UNKNOWN'
type IssueCode =
  | 'INVALID_CIN_LENGTH'
  | 'INVALID_LISTING_CODE'
  | 'INVALID_INDUSTRY_CODE'
  | 'INVALID_STATE_CODE'
  | 'UNKNOWN_STATE_CODE'
  | 'INVALID_YEAR'
  | 'HISTORICAL_YEAR'
  | 'INVALID_COMPANY_TYPE'
  | 'UNKNOWN_COMPANY_TYPE'
  | 'LISTED_PRIVATE_COMPANY'
  | 'INVALID_REGISTRATION_NUMBER'
  | 'INVALID_LLPIN_LENGTH'
  | 'INVALID_PREFIX'
  | 'INVALID_SEPARATOR'
  | 'MISSING_LLPIN_HYPHEN'
  | 'INVALID_SUFFIX'
  | 'UNKNOWN_IDENTIFIER'

export interface Issue {
  code: IssueCode
  severity: 'error' | 'warning'
  message: string
}

export interface Company {
  entityType: 'Company'
  listingStatus: 'Listed' | 'Unlisted'
  industryCode: string
  stateCode: string
  stateName: string | null
  incorporationYear: number | null
  companyTypeCode: string
  companyType: string | null
  registrationNumber: string
}

interface Partnership {
  entityType: 'LLP'
  listingStatus: 'Not applicable'
  stateName: null
  incorporationYear: null
  companyType: 'Limited Liability Partnership'
  requiresRegistryLookup: true
}

export type Outcome = { issues: Issue[] } & (
  | { kind: 'CIN'; status: 'valid' | 'review'; decoded: Company }
  | { kind: 'LLPIN'; status: 'valid'; decoded: Partnership }
  | { kind: Kind; status: 'invalid'; decoded: null }
)

export type Result = Outcome & {
  input: InputRecord
  duplicateOf: number | null
  registrationStatus: 'not_checked'
}

export interface Summary extends Record<Status, number> {
  total: number
  companies: number
  llps: number
  duplicates: number
  blankLines: number
}
export interface Batch {
  rows: Result[]
  summary: Summary
}
