import { states } from '../data/stateCodes'
import { companyTypes } from '../data/companyTypes'
import type { Issue, Outcome } from '../types/validation'

// First Indian joint-stock registration legislation (see README).
// Earlier dates need corroboration, not automatic rejection.
const firstRegistrationYear = 1850

// ASI ownership codes and Companies Act section 3(1)(c). See README for Rule 2A.
const privateTypes = new Set(['PTC', 'OPC', 'FTC', 'ULT', 'GAT'])

export function validateCin(value: string, currentYear: number): Outcome {
  const issues: Issue[] = []
  const add = (code: Issue['code'], message: string, severity: Issue['severity'] = 'error') =>
    issues.push({ code, message, severity })
  if (value.length !== 21) {
    add(
      'INVALID_CIN_LENGTH',
      'A CIN needs 21 characters. Found ' +
        value.length +
        '. Check for missing characters or extra spaces.',
    )
    return { kind: 'CIN', status: 'invalid', issues, decoded: null }
  }
  const industryCode = value.slice(1, 6)
  const stateCode = value.slice(6, 8)
  const year = value.slice(8, 12)
  const companyTypeCode = value.slice(12, 15)
  const registrationNumber = value.slice(15)
  const stateName = states.get(stateCode) ?? null
  const companyType = companyTypes.get(companyTypeCode) ?? null

  if (!/^[LU]/.test(value)) add('INVALID_LISTING_CODE', 'Start with L for listed or U for unlisted.')
  if (!/^\d{5}$/.test(industryCode))
    add('INVALID_INDUSTRY_CODE', 'Use five industry digits at positions 2–6.')
  if (!/^[A-Z]{2}$/.test(stateCode)) add('INVALID_STATE_CODE', 'Use two state letters at positions 7–8.')
  else if (!stateName)
    add(
      'UNKNOWN_STATE_CODE',
      'State code ' + stateCode + ' is unfamiliar. Check the CIN against MCA records.',
      'warning',
    )
  if (!/^\d{4}$/.test(year) || Number(year) === 0)
    add('INVALID_YEAR', 'Enter a four-digit incorporation year other than 0000 at positions 9–12.')
  else if (Number(year) > currentYear)
    add('INVALID_YEAR', 'Incorporation year cannot be later than ' + currentYear + '.')
  else if (Number(year) < firstRegistrationYear)
    add(
      'HISTORICAL_YEAR',
      'Year ' +
        year +
        ' predates India’s 1850 joint-stock registration law. Check positions 9-12 against the incorporation certificate or MCA records.',
      'warning',
    )
  if (!/^[A-Z]{3}$/.test(companyTypeCode))
    add('INVALID_COMPANY_TYPE', 'Use three company type letters at positions 13–15.')
  else if (!companyType)
    add(
      'UNKNOWN_COMPANY_TYPE',
      'Company type ' + companyTypeCode + ' is unfamiliar. Check the incorporation record.',
      'warning',
    )
  if (!/^\d{6}$/.test(registrationNumber))
    add('INVALID_REGISTRATION_NUMBER', 'End with six registration digits, including leading zeros.')

  if (issues.some((issue) => issue.severity === 'error'))
    return { kind: 'CIN', status: 'invalid', issues, decoded: null }
  if (value[0] === 'L' && privateTypes.has(companyTypeCode)) {
    add(
      'LISTED_PRIVATE_COMPANY',
      `L indicates listed status, but ${companyTypeCode} identifies a private company. Check the listing and company type against MCA records.`,
      'warning',
    )
  }

  return {
    kind: 'CIN',
    status: issues.length ? 'review' : 'valid',
    issues,
    decoded: {
      entityType: 'Company',
      listingStatus: value[0] === 'L' ? 'Listed' : 'Unlisted',
      industryCode,
      stateCode,
      stateName,
      incorporationYear: Number(year) < firstRegistrationYear ? null : Number(year),
      companyTypeCode,
      companyType,
      registrationNumber,
    },
  }
}
