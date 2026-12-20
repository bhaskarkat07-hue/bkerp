import { zipSync, strToU8 } from 'fflate'
export type Report = { name: string; rows: (string | number)[][] }
export function workbook(reports: Report[]) {
  const files: Record<string, Uint8Array> = {}
  const add = (path: string, xml: string) =>
    (files[path] = strToU8('<?xml version="1.0" encoding="UTF-8"?>' + xml))
  const base = 'http://schemas.openxmlformats.org/'
  const ns = base + 'spreadsheetml/2006/main'
  const rel = base + 'officeDocument/2006/relationships'
  const links = (body: string) =>
    '<Relationships xmlns="' + base + 'package/2006/relationships">' + body + '</Relationships>'
  const escape = (s: string) =>
    s
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  const each = (fn: (n: number, r: Report) => string) =>
    reports.map((r, i) => fn(i + 1, r)).join('')
  add(
    '[Content_Types].xml',
    '<Types xmlns="' +
      base +
      'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      each(
        (n) =>
          '<Override PartName="/xl/worksheets/sheet' +
          n +
          '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
      ) +
      '</Types>',
  )
  add(
    '_rels/.rels',
    links('<Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/>'),
  )
  add(
    'xl/workbook.xml',
    '<workbook xmlns="' +
      ns +
      '" xmlns:r="' +
      rel +
      '"><sheets>' +
      each(
        (n, r) => '<sheet name="' + escape(r.name) + '" sheetId="' + n + '" r:id="rId' + n + '"/>',
      ) +
      '</sheets></workbook>',
  )
  add(
    'xl/_rels/workbook.xml.rels',
    links(
      each(
        (n) =>
          '<Relationship Id="rId' +
          n +
          '" Type="' +
          rel +
          '/worksheet" Target="worksheets/sheet' +
          n +
          '.xml"/>',
      ),
    ),
  )
  reports.forEach(({ rows }, i) => {
    const body = rows
      .map(
        (row, j) =>
          '<row r="' +
          (j + 1) +
          '">' +
          row
            .map((v, k) => {
              const start = '<c r="' + String.fromCharCode(65 + k) + (j + 1) + '"'
              return typeof v === 'number'
                ? start + '><v>' + v + '</v></c>'
                : start + ' t="inlineStr"><is><t>' + escape(v) + '</t></is></c>'
            })
            .join('') +
          '</row>',
      )
      .join('')
    add(
      'xl/worksheets/sheet' + (i + 1) + '.xml',
      '<worksheet xmlns="' +
        ns +
        '"><cols><col min="1" max="12" width="24" customWidth="1"/></cols><sheetData>' +
        body +
        '</sheetData></worksheet>',
    )
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(zipSync(files))], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  )
  a.download = 'Work2Hire-MIS.xlsx'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
