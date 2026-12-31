'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ca-gst-hst",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "CA",
    "jurisdiction": "CA-Federal-Provincial",
    "taxYear": 2026,
    "effectiveFrom": "2025-04-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "CRA & Revenu Québec — Excise Tax Act / Provincial Sales Tax Acts",
    "officialUrl": "https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate.html",
    "checkedAt": "2026-12-31",
    "timeZone": "America/Toronto",
    "sources": [
      "Canada Revenue Agency (CRA) — Charge and Collect the Tax: Which Rate to Charge (incl. NS 14% HST effective 2025-04-01)",
      "Revenu Québec — GST (5%) and QST (9.975%) Calculation Rules (non-compounded)"
    ],
    "exclusions": [
      "Does not automatically classify zero-rated or exempt supplies (e.g., basic groceries, prescription drugs, residential rent)",
      "Excludes category-specific provincial PST exemptions and point-of-sale rebates"
    ],
    "assumptions": [
      "Single taxable supply price in CAD rounded half-up to the nearest cent (0.01 CAD)",
      "Quebec QST (9.975%) is applied on the pre-tax price independently of 5% federal GST"
    ]
  },
  "ruleSets": [
    {
      "id": "ca-2025apr-2026",
      "from": "2025-04-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "ca2026"
    }
  ],
  "format": {
    "currency": "CAD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "province",
      "type": "enum",
      "options": [
        "AB",
        "BC",
        "MB",
        "NB",
        "NL",
        "NT",
        "NS",
        "NU",
        "ON",
        "PE",
        "QC",
        "SK",
        "YT"
      ],
      "default": "ON",
      "privacy": "public",
      "required": true
    },
    {
      "id": "direction",
      "type": "enum",
      "options": [
        "fwd",
        "rev"
      ],
      "default": "fwd",
      "privacy": "public",
      "required": true
    },
    {
      "id": "amount",
      "type": "money",
      "min": "0",
      "max": "99999999999",
      "default": "100.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "q0Rev",
      "type": "money",
      "min": "0",
      "max": "99999999999",
      "default": "0.00",
      "emptyValue": "0",
      "privacy": "private",
      "required": false
    },
    {
      "id": "q1Rev",
      "type": "money",
      "min": "0",
      "max": "99999999999",
      "default": "0.00",
      "emptyValue": "0",
      "privacy": "private",
      "required": false
    },
    {
      "id": "q2Rev",
      "type": "money",
      "min": "0",
      "max": "99999999999",
      "default": "0.00",
      "emptyValue": "0",
      "privacy": "private",
      "required": false
    },
    {
      "id": "q3Rev",
      "type": "money",
      "min": "0",
      "max": "99999999999",
      "default": "0.00",
      "emptyValue": "0",
      "privacy": "private",
      "required": false
    },
    {
      "id": "isRideshare",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "on-hst-100",
      "kind": "synthetic",
      "values": {
        "province": "ON",
        "direction": "fwd",
        "amount": "100.00",
        "q0Rev": "0.00",
        "q1Rev": "0.00",
        "q2Rev": "0.00",
        "q3Rev": "0.00",
        "isRideshare": false
      }
    },
    {
      "id": "qc-gst-qst-100",
      "kind": "synthetic",
      "values": {
        "province": "QC",
        "direction": "fwd",
        "amount": "100.00",
        "q0Rev": "6800.00",
        "q1Rev": "7400.00",
        "q2Rev": "8900.00",
        "q3Rev": "8200.00",
        "isRideshare": false
      }
    }
  ],
  "params": {
    "ca2026": {
      "provinces": {
        "AB": {
          "en": "Alberta",
          "fr": "Alberta",
          "regime": "GST",
          "isHst": false,
          "hasProv": false,
          "gstBps": "5000",
          "provBps": "0",
          "hstBps": "0",
          "hstFedBps": "0",
          "hstProvBps": "0",
          "totalBps": "5000",
          "provLabel": ""
        },
        "BC": {
          "en": "British Columbia",
          "fr": "Colombie-Britannique",
          "regime": "GST+PST",
          "isHst": false,
          "hasProv": true,
          "gstBps": "5000",
          "provBps": "7000",
          "hstBps": "0",
          "hstFedBps": "0",
          "hstProvBps": "0",
          "totalBps": "12000",
          "provLabel": "PST"
        },
        "MB": {
          "en": "Manitoba",
          "fr": "Manitoba",
          "regime": "GST+RST",
          "isHst": false,
          "hasProv": true,
          "gstBps": "5000",
          "provBps": "7000",
          "hstBps": "0",
          "hstFedBps": "0",
          "hstProvBps": "0",
          "totalBps": "12000",
          "provLabel": "PST/RST"
        },
        "NB": {
          "en": "New Brunswick",
          "fr": "Nouveau-Brunswick",
          "regime": "HST",
          "isHst": true,
          "hasProv": false,
          "gstBps": "0",
          "provBps": "0",
          "hstBps": "15000",
          "hstFedBps": "5000",
          "hstProvBps": "10000",
          "totalBps": "15000",
          "provLabel": "HST"
        },
        "NL": {
          "en": "Newfoundland & Labrador",
          "fr": "Terre-Neuve-et-Labrador",
          "regime": "HST",
          "isHst": true,
          "hasProv": false,
          "gstBps": "0",
          "provBps": "0",
          "hstBps": "15000",
          "hstFedBps": "5000",
          "hstProvBps": "10000",
          "totalBps": "15000",
          "provLabel": "HST"
        },
        "NT": {
          "en": "Northwest Territories",
          "fr": "Territoires du Nord-Ouest",
          "regime": "GST",
          "isHst": false,
          "hasProv": false,
          "gstBps": "5000",
          "provBps": "0",
          "hstBps": "0",
          "hstFedBps": "0",
          "hstProvBps": "0",
          "totalBps": "5000",
          "provLabel": ""
        },
        "NS": {
          "en": "Nova Scotia",
          "fr": "Nouvelle-Écosse",
          "regime": "HST",
          "isHst": true,
          "hasProv": false,
          "gstBps": "0",
          "provBps": "0",
          "hstBps": "14000",
          "hstFedBps": "5000",
          "hstProvBps": "9000",
          "totalBps": "14000",
          "provLabel": "HST",
          "noteKey": "nsNote"
        },
        "NU": {
          "en": "Nunavut",
          "fr": "Nunavut",
          "regime": "GST",
          "isHst": false,
          "hasProv": false,
          "gstBps": "5000",
          "provBps": "0",
          "hstBps": "0",
          "hstFedBps": "0",
          "hstProvBps": "0",
          "totalBps": "5000",
          "provLabel": ""
        },
        "ON": {
          "en": "Ontario",
          "fr": "Ontario",
          "regime": "HST",
          "isHst": true,
          "hasProv": false,
          "gstBps": "0",
          "provBps": "0",
          "hstBps": "13000",
          "hstFedBps": "5000",
          "hstProvBps": "8000",
          "totalBps": "13000",
          "provLabel": "HST"
        },
        "PE": {
          "en": "Prince Edward Island",
          "fr": "Île-du-Prince-Édouard",
          "regime": "HST",
          "isHst": true,
          "hasProv": false,
          "gstBps": "0",
          "provBps": "0",
          "hstBps": "15000",
          "hstFedBps": "5000",
          "hstProvBps": "10000",
          "totalBps": "15000",
          "provLabel": "HST"
        },
        "QC": {
          "en": "Quebec",
          "fr": "Québec",
          "regime": "GST+QST",
          "isHst": false,
          "hasProv": true,
          "gstBps": "5000",
          "provBps": "9975",
          "hstBps": "0",
          "hstFedBps": "0",
          "hstProvBps": "0",
          "totalBps": "14975",
          "provLabel": "QST",
          "noteKey": "qcNote"
        },
        "SK": {
          "en": "Saskatchewan",
          "fr": "Saskatchewan",
          "regime": "GST+PST",
          "isHst": false,
          "hasProv": true,
          "gstBps": "5000",
          "provBps": "6000",
          "hstBps": "0",
          "hstFedBps": "0",
          "hstProvBps": "0",
          "totalBps": "11000",
          "provLabel": "PST"
        },
        "YT": {
          "en": "Yukon",
          "fr": "Yukon",
          "regime": "GST",
          "isHst": false,
          "hasProv": false,
          "gstBps": "5000",
          "provBps": "0",
          "hstBps": "0",
          "hstFedBps": "0",
          "hstProvBps": "0",
          "totalBps": "5000",
          "provLabel": ""
        }
      },
      "bpsBase": "100000",
      "maxAmountCents": "99999999999",
      "smallSupplierThresholdCents": "3000000",
      "nearThresholdCents": "2400000"
    }
  },
  "nodes": [
    {
      "id": "checkedAmount",
      "op": "round.clamp",
      "args": [
        "$in.amount"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCents"
    },
    {
      "id": "isRev",
      "op": "logic.eq",
      "args": [
        "$in.direction",
        {
          "literal": "rev"
        }
      ]
    },
    {
      "id": "provIsHst",
      "op": "lookup.exact",
      "args": [
        "$p.provinces",
        "$in.province"
      ],
      "field": "isHst"
    },
    {
      "id": "provHasProv",
      "op": "lookup.exact",
      "args": [
        "$p.provinces",
        "$in.province"
      ],
      "field": "hasProv"
    },
    {
      "id": "provGstBps",
      "op": "lookup.exact",
      "args": [
        "$p.provinces",
        "$in.province"
      ],
      "field": "gstBps"
    },
    {
      "id": "provProvBps",
      "op": "lookup.exact",
      "args": [
        "$p.provinces",
        "$in.province"
      ],
      "field": "provBps"
    },
    {
      "id": "provHstBps",
      "op": "lookup.exact",
      "args": [
        "$p.provinces",
        "$in.province"
      ],
      "field": "hstBps"
    },
    {
      "id": "provHstFedBps",
      "op": "lookup.exact",
      "args": [
        "$p.provinces",
        "$in.province"
      ],
      "field": "hstFedBps"
    },
    {
      "id": "provTotalBps",
      "op": "lookup.exact",
      "args": [
        "$p.provinces",
        "$in.province"
      ],
      "field": "totalBps"
    },
    {
      "id": "fwdHst",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.provHstBps",
        "$p.bpsBase"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fwdHstFed",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.provHstFedBps",
        "$p.bpsBase"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fwdHstProv",
      "op": "math.sub",
      "args": [
        "$n.fwdHst",
        "$n.fwdHstFed"
      ]
    },
    {
      "id": "fwdGst",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.provGstBps",
        "$p.bpsBase"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fwdProv",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.provProvBps",
        "$p.bpsBase"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fwdNonHstTax",
      "op": "math.add",
      "args": [
        "$n.fwdGst",
        "$n.fwdProv"
      ]
    },
    {
      "id": "fwdTotalTax",
      "op": "logic.if",
      "args": [
        "$n.provIsHst",
        "$n.fwdHst",
        "$n.fwdNonHstTax"
      ]
    },
    {
      "id": "fwdTotal",
      "op": "math.add",
      "args": [
        "$n.checkedAmount",
        "$n.fwdTotalTax"
      ]
    },
    {
      "id": "grossDenom",
      "op": "math.add",
      "args": [
        "$p.bpsBase",
        "$n.provTotalBps"
      ]
    },
    {
      "id": "revSubtotal",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$p.bpsBase",
        "$n.grossDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "revTotalTax",
      "op": "math.sub",
      "args": [
        "$n.checkedAmount",
        "$n.revSubtotal"
      ]
    },
    {
      "id": "revHstFed",
      "op": "math.mulDivRound",
      "args": [
        "$n.revTotalTax",
        "$n.provHstFedBps",
        "$n.provTotalBps"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "revHstProv",
      "op": "math.sub",
      "args": [
        "$n.revTotalTax",
        "$n.revHstFed"
      ]
    },
    {
      "id": "revDualGst",
      "op": "math.mulDivRound",
      "args": [
        "$n.revTotalTax",
        "$n.provGstBps",
        "$n.provTotalBps"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "revDualProv",
      "op": "math.sub",
      "args": [
        "$n.revTotalTax",
        "$n.revDualGst"
      ]
    },
    {
      "id": "revNonHstGst",
      "op": "logic.if",
      "args": [
        "$n.provHasProv",
        "$n.revDualGst",
        "$n.revTotalTax"
      ]
    },
    {
      "id": "revNonHstProv",
      "op": "logic.if",
      "args": [
        "$n.provHasProv",
        "$n.revDualProv",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "subtotalCents",
      "op": "logic.if",
      "args": [
        "$n.isRev",
        "$n.revSubtotal",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "totalTaxCents",
      "op": "logic.if",
      "args": [
        "$n.isRev",
        "$n.revTotalTax",
        "$n.fwdTotalTax"
      ]
    },
    {
      "id": "totalCents",
      "op": "logic.if",
      "args": [
        "$n.isRev",
        "$n.checkedAmount",
        "$n.fwdTotal"
      ]
    },
    {
      "id": "hstActiveVal",
      "op": "logic.if",
      "args": [
        "$n.isRev",
        "$n.revTotalTax",
        "$n.fwdHst"
      ]
    },
    {
      "id": "hstCents",
      "op": "logic.if",
      "args": [
        "$n.provIsHst",
        "$n.hstActiveVal",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hstFedActiveVal",
      "op": "logic.if",
      "args": [
        "$n.isRev",
        "$n.revHstFed",
        "$n.fwdHstFed"
      ]
    },
    {
      "id": "hstFedCents",
      "op": "logic.if",
      "args": [
        "$n.provIsHst",
        "$n.hstFedActiveVal",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hstProvActiveVal",
      "op": "logic.if",
      "args": [
        "$n.isRev",
        "$n.revHstProv",
        "$n.fwdHstProv"
      ]
    },
    {
      "id": "hstProvCents",
      "op": "logic.if",
      "args": [
        "$n.provIsHst",
        "$n.hstProvActiveVal",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "gstActiveVal",
      "op": "logic.if",
      "args": [
        "$n.isRev",
        "$n.revNonHstGst",
        "$n.fwdGst"
      ]
    },
    {
      "id": "gstCents",
      "op": "logic.if",
      "args": [
        "$n.provIsHst",
        {
          "int": "0"
        },
        "$n.gstActiveVal"
      ]
    },
    {
      "id": "provActiveVal",
      "op": "logic.if",
      "args": [
        "$n.isRev",
        "$n.revNonHstProv",
        "$n.fwdProv"
      ]
    },
    {
      "id": "provTaxCents",
      "op": "logic.if",
      "args": [
        "$n.provIsHst",
        {
          "int": "0"
        },
        "$n.provActiveVal"
      ]
    },
    {
      "id": "q0Cents",
      "op": "round.clamp",
      "args": [
        "$in.q0Rev"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCents"
    },
    {
      "id": "q1Cents",
      "op": "round.clamp",
      "args": [
        "$in.q1Rev"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCents"
    },
    {
      "id": "q2Cents",
      "op": "round.clamp",
      "args": [
        "$in.q2Rev"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCents"
    },
    {
      "id": "q3Cents",
      "op": "round.clamp",
      "args": [
        "$in.q3Rev"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCents"
    },
    {
      "id": "q01Sum",
      "op": "math.add",
      "args": [
        "$n.q0Cents",
        "$n.q1Cents"
      ]
    },
    {
      "id": "q012Sum",
      "op": "math.add",
      "args": [
        "$n.q01Sum",
        "$n.q2Cents"
      ]
    },
    {
      "id": "trackerTotalCents",
      "op": "math.add",
      "args": [
        "$n.q012Sum",
        "$n.q3Cents"
      ]
    },
    {
      "id": "trackerOverRaw",
      "op": "math.sub",
      "args": [
        "$n.trackerTotalCents",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "trackerOverByCents",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.trackerOverRaw"
      ]
    },
    {
      "id": "trackerRemRaw",
      "op": "math.sub",
      "args": [
        "$p.smallSupplierThresholdCents",
        "$n.trackerTotalCents"
      ]
    },
    {
      "id": "trackerRemPos",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.trackerRemRaw"
      ]
    },
    {
      "id": "trackerPctTenths",
      "op": "math.mulDivRound",
      "args": [
        "$n.trackerTotalCents",
        {
          "int": "1000"
        },
        "$p.smallSupplierThresholdCents"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "q0SingleOver",
      "op": "logic.gt",
      "args": [
        "$n.q0Cents",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "q1SingleOver",
      "op": "logic.gt",
      "args": [
        "$n.q1Cents",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "q2SingleOver",
      "op": "logic.gt",
      "args": [
        "$n.q2Cents",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "q3SingleOver",
      "op": "logic.gt",
      "args": [
        "$n.q3Cents",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "singleQuarterExceeded",
      "op": "logic.or",
      "args": [
        "$n.q0SingleOver",
        "$n.q1SingleOver",
        "$n.q2SingleOver",
        "$n.q3SingleOver"
      ]
    },
    {
      "id": "singleTrig3",
      "op": "logic.if",
      "args": [
        "$n.q3SingleOver",
        {
          "int": "3"
        },
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "singleTrig2",
      "op": "logic.if",
      "args": [
        "$n.q2SingleOver",
        {
          "int": "2"
        },
        "$n.singleTrig3"
      ]
    },
    {
      "id": "singleTrig1",
      "op": "logic.if",
      "args": [
        "$n.q1SingleOver",
        {
          "int": "1"
        },
        "$n.singleTrig2"
      ]
    },
    {
      "id": "singleTriggerIdx",
      "op": "logic.if",
      "args": [
        "$n.q0SingleOver",
        {
          "int": "0"
        },
        "$n.singleTrig1"
      ]
    },
    {
      "id": "fourQuarterExceeded",
      "op": "logic.gt",
      "args": [
        "$n.trackerTotalCents",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "cum0Over",
      "op": "logic.gt",
      "args": [
        "$n.q0Cents",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "cum1Over",
      "op": "logic.gt",
      "args": [
        "$n.q01Sum",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "cum2Over",
      "op": "logic.gt",
      "args": [
        "$n.q012Sum",
        "$p.smallSupplierThresholdCents"
      ]
    },
    {
      "id": "fourTrig3",
      "op": "logic.if",
      "args": [
        "$n.fourQuarterExceeded",
        {
          "int": "3"
        },
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "fourTrig2",
      "op": "logic.if",
      "args": [
        "$n.cum2Over",
        {
          "int": "2"
        },
        "$n.fourTrig3"
      ]
    },
    {
      "id": "fourTrig1",
      "op": "logic.if",
      "args": [
        "$n.cum1Over",
        {
          "int": "1"
        },
        "$n.fourTrig2"
      ]
    },
    {
      "id": "fourTriggerIdx",
      "op": "logic.if",
      "args": [
        "$n.cum0Over",
        {
          "int": "0"
        },
        "$n.fourTrig1"
      ]
    },
    {
      "id": "nearThreshold",
      "op": "logic.gte",
      "args": [
        "$n.trackerTotalCents",
        "$p.nearThresholdCents"
      ]
    },
    {
      "id": "statusAfterNear",
      "op": "logic.if",
      "args": [
        "$n.nearThreshold",
        {
          "literal": "near-threshold"
        },
        {
          "literal": "small-supplier"
        }
      ]
    },
    {
      "id": "statusAfterFourQ",
      "op": "logic.if",
      "args": [
        "$n.fourQuarterExceeded",
        {
          "literal": "four-quarter-exceeded"
        },
        "$n.statusAfterNear"
      ]
    },
    {
      "id": "statusAfterSingleQ",
      "op": "logic.if",
      "args": [
        "$n.singleQuarterExceeded",
        {
          "literal": "single-quarter-exceeded"
        },
        "$n.statusAfterFourQ"
      ]
    },
    {
      "id": "trackerStatus",
      "op": "logic.if",
      "args": [
        "$in.isRideshare",
        {
          "literal": "rideshare-required"
        },
        "$n.statusAfterSingleQ"
      ]
    },
    {
      "id": "trackerRemAfterSingle",
      "op": "logic.if",
      "args": [
        "$n.singleQuarterExceeded",
        {
          "int": "0"
        },
        "$n.trackerRemPos"
      ]
    },
    {
      "id": "trackerRemainingCents",
      "op": "logic.if",
      "args": [
        "$in.isRideshare",
        "$n.trackerRemPos",
        "$n.trackerRemAfterSingle"
      ]
    },
    {
      "id": "trigAfterFour",
      "op": "logic.if",
      "args": [
        "$n.fourQuarterExceeded",
        "$n.fourTriggerIdx",
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "trigAfterSingle",
      "op": "logic.if",
      "args": [
        "$n.singleQuarterExceeded",
        "$n.singleTriggerIdx",
        "$n.trigAfterFour"
      ]
    },
    {
      "id": "trackerTriggerIdx",
      "op": "logic.if",
      "args": [
        "$in.isRideshare",
        {
          "int": "-1"
        },
        "$n.trigAfterSingle"
      ]
    }
  ],
  "outputs": [
    {
      "id": "inputCents",
      "ref": "$n.checkedAmount",
      "type": "money"
    },
    {
      "id": "subtotalCents",
      "ref": "$n.subtotalCents",
      "type": "money"
    },
    {
      "id": "gstCents",
      "ref": "$n.gstCents",
      "type": "money"
    },
    {
      "id": "provTaxCents",
      "ref": "$n.provTaxCents",
      "type": "money"
    },
    {
      "id": "hstCents",
      "ref": "$n.hstCents",
      "type": "money"
    },
    {
      "id": "hstFedCents",
      "ref": "$n.hstFedCents",
      "type": "money"
    },
    {
      "id": "hstProvCents",
      "ref": "$n.hstProvCents",
      "type": "money"
    },
    {
      "id": "totalTaxCents",
      "ref": "$n.totalTaxCents",
      "type": "money"
    },
    {
      "id": "totalCents",
      "ref": "$n.totalCents",
      "type": "money"
    },
    {
      "id": "trackerTotalCents",
      "ref": "$n.trackerTotalCents",
      "type": "money"
    },
    {
      "id": "trackerRemainingCents",
      "ref": "$n.trackerRemainingCents",
      "type": "money"
    },
    {
      "id": "trackerOverByCents",
      "ref": "$n.trackerOverByCents",
      "type": "money"
    },
    {
      "id": "trackerPctTenths",
      "ref": "$n.trackerPctTenths",
      "type": "decimal",
      "scale": 1,
      "unit": "%"
    },
    {
      "id": "trackerStatus",
      "ref": "$n.trackerStatus",
      "type": "text"
    },
    {
      "id": "trackerTriggerIdx",
      "ref": "$n.trackerTriggerIdx",
      "type": "integer"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalCents",
          "subtotalCents",
          "totalTaxCents"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "allowlist",
    "shareFields": [
      "province",
      "direction"
    ],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "CA-LAW-SPEC-CASE1-ON-100",
      "CA-LAW-SPEC-CASE2-NS-100",
      "CA-LAW-SPEC-CASE3-QC-100",
      "CA-LAW-SPEC-CASE4-BC-100",
      "CA-LAW-SPEC-CASE5-AB-100",
      "CA-REV-ON-113",
      "CA-REV-QC-100-CONSERVATION",
      "CA-HST-SPLIT-TAIL-ON-0P33",
      "CA-TRACKER-EXACT-30K",
      "CA-TRACKER-FOUR-Q-BREACH",
      "CA-TRACKER-SINGLE-Q-BREACH",
      "CA-TRACKER-RIDESHARE"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
