# FileSure India · CIN & LLPIN validator

A client-side tool for checking lists of Indian company and limited liability partnership identifiers. A valid format does **not** establish issuance, legal existence, active status or current registration. For official verification use [MCA](https://www.mca.gov.in/).

## Run locally

Use Node.js 24 LTS and npm. The first installation requires access to the npm registry. From the directory containing package.json run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. No credentials, environment variables, API or database are needed.

| Command | Purpose |
| --- | --- |
| npm run lint | ESLint with zero warnings allowed |
| npm run typecheck | Strict TypeScript checks |
| npm test | Vitest, including two 10,000-entry batches |
| npm run test:watch | Rerun tests on edits |
| npm run build | Type-check and bundle into dist |
| npm run preview | Serve the production build locally after building |

## Try it

Choose **Load sample** to load a new list after confirming replacement of any nonblank input with seven lines. Select **Validate identifiers** or press Ctrl/Command + Enter. Expect five valid formats, one review and one invalid format. The duplicate is counted in the five valid rows. Some sample lines deliberately contain errors.

- Paste one identifier per line. Blank lines are ignored. Original line numbers include blank lines. Only surrounding whitespace and ASCII letter case are normalized for checking. Original line contents remain visible. Browsers normalize textarea line endings.
- Select a summary count to filter the list. Search checks the normalized identifier and decoded state, type, entity and listing text. The full terms Listed and Unlisted match the encoded listing status exactly, regardless of case. A three-letter prefix followed by a hyphen is checked as an LLPIN even with a long suffix. The format dropdown includes malformed candidates. Reset filters to see the whole batch.
- Duplicate rows point to the first matching normalized entry, even when invalid. Editing input clears old results. Clear resets the workspace.
- CSV exports all matching rows across pages, in input order. It includes original and normalized input, registration status and explanations. Fields are quoted, embedded quotes doubled and a UTF-8 BOM included. Formula-like values receive a leading apostrophe to reduce spreadsheet formula execution risk. Treat exports as sensitive if your input is sensitive.
- Validation runs in memory. The app sends no input to a server and stores no history. The optional lookup link opens MCA separately without passing identifiers.

## Validation decisions

A domestic CIN is 21 characters. The segments in `L24219HR1985PLC122802` are

| Positions | Example | Check |
| --- | --- | --- |
| 1 | L | L listed or U unlisted |
| 2–6 | 24219 | Five industry digits |
| 7–8 | HR | Two letters, Haryana in this example |
| 9–12 | 1985 | Four digits, 1850 through the device's current year for an unflagged result |
| 13–15 | PLC | Three letters, public limited in this example |
| 16–21 | 122802 | Six registration digits, leading zeros retained |

A domestic LLPIN such as `AAB-9711` takes three letters, an ASCII hyphen and four digits. The observed format does not provide a reliable way to infer state or incorporation year. Both remain null and are shown as **Registry lookup required**. Company listing status is not applicable. Foreign FCRN and FLLPIN formats are outside scope.

| Result | Meaning |
| --- | --- |
| Format matches | The supported structure and reference checks passed. Fabricated values can still pass. |
| Needs review | A code is unfamiliar, the year predates 1850, or L appears with a private company type. Known fields are still shown. |
| Invalid format | A structural or year check failed, or the identifier is unsupported. Decoding is suppressed. |

Candidate detection is heuristic for malformed entries. Structural errors take precedence over warnings. Incorrect lengths are handled before interpreting shifted CIN segments. Industry and registration numbers are checked for shape only. Type and listing describe the submitted CIN and may be outdated. Year 0000, non-numeric years and future years are invalid. Earlier nonzero years before 1850 trigger review. The supplied year stays in the warning and original CIN, while the decoded year is null and the table and CSV show “Check year”. Reference tables are not exhaustive historical registers. CT and LH are supported, while CG and LA are left for review. PN/MH, TZ/TN, UR, OR, TG, PY and the historical DN and DD jurisdictions are retained. NPL is displayed as non-profit without assigning a legal section.

## What a match means

Changing the last digit of L17110MH1973PLC019786 to 7 preserves its structure. Neither result establishes that the exact number was issued. Each row and CSV records registration separately as not checked. To confirm a record, open [MCA Master Data Services](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html), or choose MCA Services → Master Data if redirected, search the exact CIN or LLPIN and compare the returned identifier and company details. No search runs automatically.

The [Supreme Court’s historical account, paragraph 15.16](https://api.sci.gov.in/supremecourt/2020/212/212_2020_31_1503_27229_Judgement_26-Mar-2021.pdf#page=104) identifies 1850 as the earliest Indian legislation regulating registered joint-stock companies. This is a review threshold, not a statutory lower bound on all present-day CINs. It allows older records to be investigated individually.

The [RoC-wise government dataset](https://data.gov.in/resource/registrars-companies-roc-wise-company-master-data) reports coverage through 3 November 2023. A missing record there could be newer or changed. The [API Setu procedure](https://cdn.apisetu.gov.in/portal/assets/SOP-APISETU.pdf) describes provider approval and credentials. No current, unrestricted browser-safe lookup was verified.

### Listing and company type

For example, `L62013MH2023PTC411571` passes the character checks but combines listed status with a private company code. The validator marks L with PTC, FTC, ULT, GAT or OPC as **Needs review**. The result retains both encoded values for comparison with MCA records. A warning does not establish that a CIN is false.

- The [2024–25 ASI manual, section 3.3.3.1](https://mahaces.maharashtra.gov.in/files/survey/ASI%20Manual%202024-25.pdf#page=25) identifies the private ownership codes. The [Companies Act, sections 2(68) and 3(1)(c)](https://www.indiacode.nic.in/bitstream/123456789/2114/5/A2013-18.pdf) restricts public invitations by private companies and treats one-person companies as private.
- [MCA Rule 2A(b)](https://www.mca.gov.in/Ministry/pdf/CompaniesSpecification2ndAmndtRules_22022021.pdf) excludes certain private companies with listed, privately placed non-convertible debt from the listed-company definition. The CIN alone cannot identify the securities involved or the record's history.
- Public companies may be unlisted. Government ownership alone does not establish listing. [MCA INC-6](https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_INC-6.pdf) permits company conversions. INC-22 below describes changes of jurisdiction. The original year therefore cannot reliably date the current type, state code or registration sequence. No new year or serial-number cutoffs apply.

## Architecture and performance

React renders the editor, guide and results. Tailwind CSS uses its Vite plugin. Lucide icons are imported individually. The project uses local React state and a typed, framework-independent validation engine.

- `src/types/validation.ts` defines the result union. Invalid entries have no decoded object. LLP state and year can only be null. Registration status is always not_checked.
- `src/data/` holds the supported mappings. Add evidence and regression tests when changing them.
- `src/lib/` handles normalization, classification, validators, batch counts, filtering and CSV. Tests run in Node without a simulated DOM.
- `src/App.tsx` coordinates input and progress. `src/components/` contains the guide and results. Mobile layouts present each row as a labelled card.

The batch pass uses a Map for first occurrences and is linear in input size on average. The browser yields every 2,000 lines during large checks. Pastes of 16,000 characters or more replace the selected range directly, so native undo may differ for large pastes. Search is deferred and pagination renders 50 rows at once. All input, results and exported CSV still occupy browser memory. Very large inputs may exceed device limits. No background worker or server is required for the tested 10,000-entry case.

## Evidence and limitations

- [MoSPI Annual Survey of Industries 2023–24, section 3.3.3](https://www.mospi.gov.in/sites/default/files/publication_reports/ASI/Instruction-Manual-2023-24.pdf) and the [Delhi government instruction manual](https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_instruction_manual_1.pdf) describe CIN segments and ownership codes.
- [MCA registration list](https://www.mca.gov.in/Ministry/pdf/List_of_LLPs_2014.pdf) shows LLPIN examples and separate registration dates. [MCA master metadata](https://mcacdm.nic.in/docs/metadata.pdf) describes company class and related fields.
- [Chhattisgarh regulator](https://cserc.gov.in/upload/upload_news/11-02-2026_1770812576.pdf) and [Ladakh government enterprise](https://cdnbbsr.s3waas.gov.in/s395192c98732387165bf8e396c0f2dad2/uploads/2023/09/20230927302296646.pdf) show actual CT and LH identifiers. [SEBI-hosted Bajaj Auto disclosure](https://www.sebi.gov.in/sebi_data/commondocs/feb-2024/Bajaj_Auto_Limited_PA_p.pdf) illustrates PN. [MCA historical company list](https://www.mca.gov.in/LLP/dca/Defaulters_List/DIRLIST10_01900000_02050000.pdf) includes TZ. These are examples, not a complete official CIN codebook.
- [MCA INC-22 instructions](https://www.mca.gov.in/content/dam/mca-aem-forms/instructionkits/Instruction%20Kit_INC-22.pdf) explain changes in CIN after certain registered-office shifts.
- [MCA export portal](https://mcacdm.nic.in/company-master-details) uses CAPTCHA. The [access inventory](https://mcacdm.nic.in/docs/Data_Framework_Datasets_ocr-20261120.pdf) classifies the full LLP master dataset as restricted. A reliable unrestricted bulk lookup was not established. No registry snapshot, scraping or paid service is included.

## Vercel deployment

1. Extract the ZIP. Commit the project including package-lock.json to a Git repository.
2. Import the repository in Vercel and select the folder containing package.json as the project root.
3. Choose the [Vite preset](https://vercel.com/docs/frameworks/frontend/vite), Node 24, install command `npm ci`, build command `npm run build` and output directory `dist`.
4. Deploy a preview. Check sample counts, empty submission, mobile cards, filters and CSV before promoting to production.

This is a single static page without client-side routes, serverless functions or custom rewrites.
