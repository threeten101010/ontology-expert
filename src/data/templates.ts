import type { Ontology, SemanticUniverse } from '../types/ontology';

export interface OntologyTemplate {
  id: string;
  name: string;
  description: string;
  category: 'Defense' | 'Enterprise' | 'IoT';
  ontology: Ontology;
  universe: SemanticUniverse;
}

export const TEMPLATES: OntologyTemplate[] = [
  {
    "id": "anduril-lattice-tactical",
    "name": "Lattice Tactical Defense",
    "description": "Defense operations representation inspired by Anduril Lattice. Designed for real-world assets, sensor tracks, targets, and tactical control loops.",
    "category": "Defense",
    "ontology": {
      "objectTypes": [
        {
          "id": "asset",
          "label": "Defense Asset",
          "description": "A physical deployment asset capable of sensing or interdiction (e.g., Altius Drone, Sentry Tower, Ghost UGV).",
          "icon": "Shield",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique asset callsign/ID"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Display name of the asset"
            },
            {
              "name": "class",
              "type": "string",
              "required": true,
              "description": "Asset type: Drone, Tower, UGV, Radar"
            },
            {
              "name": "batteryLevel",
              "type": "number",
              "required": true,
              "description": "Remaining battery percentage"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Current operating state: IDLE, PATROL, INTERCEPT, FAULT"
            },
            {
              "name": "latitude",
              "type": "number",
              "required": true,
              "description": "Current latitude coordinate"
            },
            {
              "name": "longitude",
              "type": "number",
              "required": true,
              "description": "Current longitude coordinate"
            }
          ]
        },
        {
          "id": "target",
          "label": "Tactical Target",
          "description": "An entity detected in the perimeter requiring classification, tracking, and potential response.",
          "icon": "Target",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique system-generated target tracker ID"
            },
            {
              "name": "classification",
              "type": "string",
              "required": true,
              "description": "Threat vector: HOSTILE, SUSPECT, CIVILIAN, FRIENDLY"
            },
            {
              "name": "speed",
              "type": "number",
              "required": true,
              "description": "Detected speed in knots"
            },
            {
              "name": "heading",
              "type": "number",
              "required": true,
              "description": "Direction angle in degrees"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Tactical status: TRACKING, LOST, NEUTRALIZED"
            },
            {
              "name": "latitude",
              "type": "number",
              "required": true,
              "description": "Last reported latitude coordinate"
            },
            {
              "name": "longitude",
              "type": "number",
              "required": true,
              "description": "Last reported longitude coordinate"
            }
          ]
        },
        {
          "id": "operator",
          "label": "Command Operator",
          "description": "The human or agentic command node holding operational control over assets.",
          "icon": "User",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Operator ID code"
            },
            {
              "name": "callsign",
              "type": "string",
              "required": true,
              "description": "Operator operational callsign"
            },
            {
              "name": "clearanceLevel",
              "type": "string",
              "required": true,
              "description": "Security authorization tier"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Duty status: ON_DUTY, STANDBY"
            },
            {
              "name": "clearanceCode",
              "type": "string",
              "required": true,
              "description": "[CLIENT CONFIDENTIAL] Private hash index for security clearance audit logs"
            }
          ]
        },
        {
          "id": "sensor_track",
          "label": "Sensor Observation",
          "description": "Raw signal track generated by sensor telemetry (RF, Thermal, Radar, Optical).",
          "icon": "Activity",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique telemetry packet ID"
            },
            {
              "name": "sensorType",
              "type": "string",
              "required": true,
              "description": "Sensing modality: INFRARED, RADAR, ACOUSTIC, Lidar"
            },
            {
              "name": "signalStrength",
              "type": "number",
              "required": true,
              "description": "Signal-to-noise ratio in dB"
            },
            {
              "name": "detectedAt",
              "type": "string",
              "required": true,
              "description": "UTC timestamp of observation"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "track_originates_from",
          "label": "originates from",
          "sourceTypeId": "sensor_track",
          "targetTypeId": "asset",
          "cardinality": "many-to-one",
          "description": "Sensor track data stream produced by a specific hardware asset."
        },
        {
          "id": "operator_controls_asset",
          "label": "controls asset",
          "sourceTypeId": "operator",
          "targetTypeId": "asset",
          "cardinality": "one-to-many",
          "description": "Command link showing direct asset command hierarchy."
        },
        {
          "id": "asset_tracks_target",
          "label": "tracks target",
          "sourceTypeId": "asset",
          "targetTypeId": "target",
          "cardinality": "one-to-many",
          "description": "A physical asset actively illuminating or tracking a tactical target."
        }
      ],
      "actionTypes": [
        {
          "id": "neutralize_threat",
          "label": "Resolve and Neutralize Threat",
          "description": "Officially registers a threat vector as fully resolved and neutralized.",
          "affectedObjectTypeId": "target",
          "parameters": [
            {
              "name": "resolutionMethod",
              "type": "string",
              "required": true,
              "description": "Method: Jammed, Escorted Out, Disintegrated"
            }
          ],
          "logic": "Set target.status = \"NEUTRALIZED\", remove active tracking links"
        },
        {
          "id": "interdict_target",
          "label": "Initiate Interception",
          "description": "Directs an interceptor drone to track, match speed, and visually identify a hostile target.",
          "affectedObjectTypeId": "asset",
          "parameters": [
            {
              "name": "targetId",
              "type": "string",
              "required": true,
              "description": "The ID of the target to intercept"
            }
          ],
          "logic": "Set asset.status = \"INTERCEPT\" and establish \"tracks target\" link to targetId"
        },
        {
          "id": "assign_patrol_path",
          "label": "Assign Patrol Coordinates",
          "description": "Commands an active drone or UGV to reposition and begin autonomous patrol.",
          "affectedObjectTypeId": "asset",
          "parameters": [
            {
              "name": "targetLatitude",
              "type": "string",
              "required": true,
              "description": "Destination latitude"
            },
            {
              "name": "targetLongitude",
              "type": "string",
              "required": true,
              "description": "Destination longitude"
            }
          ],
          "logic": "Update asset.latitude and asset.longitude, set asset.status = \"PATROL\""
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "TRK-RADAR-202",
          "typeId": "sensor_track",
          "properties": {
            "id": "TRK-RADAR-202",
            "sensorType": "RADAR",
            "signalStrength": 12.3,
            "detectedAt": "2026-06-02T13:39:15Z"
          }
        },
        {
          "id": "TGT-HOSTILE-99",
          "typeId": "target",
          "properties": {
            "id": "TGT-HOSTILE-99",
            "classification": "HOSTILE",
            "speed": 45,
            "heading": 182,
            "status": "TRACKING",
            "latitude": 32.7225,
            "longitude": -117.154
          }
        },
        {
          "id": "AN-ALTIUS-04",
          "typeId": "asset",
          "properties": {
            "id": "AN-ALTIUS-04",
            "name": "Altius Interceptor 4",
            "class": "Drone",
            "batteryLevel": 42,
            "status": "INTERCEPT",
            "latitude": 32.7212,
            "longitude": -117.1555
          }
        },
        {
          "id": "TRK-IR-401",
          "typeId": "sensor_track",
          "properties": {
            "id": "TRK-IR-401",
            "sensorType": "INFRARED",
            "signalStrength": 24.8,
            "detectedAt": "2026-06-02T13:38:00Z"
          }
        },
        {
          "id": "AN-SENTRY-09",
          "typeId": "asset",
          "properties": {
            "id": "AN-SENTRY-09",
            "name": "Border Sentry Tower 9",
            "class": "Tower",
            "batteryLevel": 100,
            "status": "IDLE",
            "latitude": 32.7301,
            "longitude": -117.1824
          }
        },
        {
          "id": "TGT-SUSPECT-02",
          "typeId": "target",
          "properties": {
            "id": "TGT-SUSPECT-02",
            "classification": "SUSPECT",
            "speed": 12,
            "heading": 95,
            "status": "TRACKING",
            "latitude": 32.712,
            "longitude": -117.168
          }
        },
        {
          "id": "AN-GHOST-01",
          "typeId": "asset",
          "properties": {
            "id": "AN-GHOST-01",
            "name": "Ghost UGV Alpha",
            "class": "UGV",
            "batteryLevel": 87,
            "status": "PATROL",
            "latitude": 32.7157,
            "longitude": -117.1611
          }
        },
        {
          "id": "OP-VANGUARD",
          "typeId": "operator",
          "properties": {
            "id": "OP-VANGUARD",
            "callsign": "Vanguard Actual",
            "clearanceLevel": "LEVEL_5",
            "status": "ON_DUTY",
            "clearanceCode": "SEC-CLEAR-HASH-9988-VANGUARD"
          }
        }
      ],
      "links": [
        {
          "id": "L-3",
          "typeId": "track_originates_from",
          "sourceInstanceId": "TRK-IR-401",
          "targetInstanceId": "AN-ALTIUS-04"
        },
        {
          "id": "L-5",
          "typeId": "operator_controls_asset",
          "sourceInstanceId": "OP-VANGUARD",
          "targetInstanceId": "AN-ALTIUS-04"
        },
        {
          "id": "L-1",
          "typeId": "asset_tracks_target",
          "sourceInstanceId": "AN-ALTIUS-04",
          "targetInstanceId": "TGT-HOSTILE-99"
        },
        {
          "id": "L-6",
          "typeId": "operator_controls_asset",
          "sourceInstanceId": "OP-VANGUARD",
          "targetInstanceId": "AN-GHOST-01"
        },
        {
          "id": "L-2",
          "typeId": "asset_tracks_target",
          "sourceInstanceId": "AN-GHOST-01",
          "targetInstanceId": "TGT-SUSPECT-02"
        },
        {
          "id": "L-4",
          "typeId": "track_originates_from",
          "sourceInstanceId": "TRK-RADAR-202",
          "targetInstanceId": "AN-SENTRY-09"
        }
      ]
    }
  },
  {
    "id": "corporate-financial-control",
    "name": "Corporate Financial Control",
    "description": "Enterprise management accounting and business control ontology. Manages cost center budgets, SaaS line item limits, and employee expense claims approvals.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "cost_center",
          "label": "Cost Center",
          "description": "An organizational unit or department responsible for cost allocation controls.",
          "icon": "PieChart",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique department cost center code"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Organizational department name"
            },
            {
              "name": "allocatedBudget",
              "type": "number",
              "required": true,
              "description": "Annual budget allocated to department in base currency"
            }
          ]
        },
        {
          "id": "budget_line",
          "label": "Budget Line Item",
          "description": "A specific ledger budget category within a cost center.",
          "icon": "TrendingUp",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Ledger budget line reference code"
            },
            {
              "name": "description",
              "type": "string",
              "required": true,
              "description": "Purpose of the budget category"
            },
            {
              "name": "limitAmount",
              "type": "number",
              "required": true,
              "description": "Maximum spending threshold cap"
            },
            {
              "name": "currentSpent",
              "type": "number",
              "required": true,
              "description": "Total spent/debited amount so far"
            }
          ]
        },
        {
          "id": "expense_report",
          "label": "Expense Claim",
          "description": "An employee reimbursement claim submitted for business purchases.",
          "icon": "FileText",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Expense claim sequence ID"
            },
            {
              "name": "claimant",
              "type": "string",
              "required": true,
              "description": "Employee ID submitting the report"
            },
            {
              "name": "amount",
              "type": "number",
              "required": true,
              "description": "Expense amount claimed"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Approval state: PENDING, APPROVED, REJECTED, REIMBURSED"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "cost_center_has_budget",
          "label": "has budget line",
          "sourceTypeId": "cost_center",
          "targetTypeId": "budget_line",
          "cardinality": "one-to-many",
          "description": "Binds specific ledger categories to the department cost center."
        },
        {
          "id": "expense_charged_to_cost_center",
          "label": "charged to center",
          "sourceTypeId": "expense_report",
          "targetTypeId": "cost_center",
          "cardinality": "many-to-one",
          "description": "Declares which department cost center pays for the expense report."
        },
        {
          "id": "expense_debited_from_budget",
          "label": "debited from budget",
          "sourceTypeId": "expense_report",
          "targetTypeId": "budget_line",
          "cardinality": "many-to-one",
          "description": "Links the expense report to the specific budget cap line item."
        }
      ],
      "actionTypes": [
        {
          "id": "approve_expense",
          "label": "Approve Expense Report",
          "description": "Authorizes an expense report and initiates the budget debit transaction.",
          "affectedObjectTypeId": "expense_report",
          "parameters": [
            {
              "name": "approverId",
              "type": "string",
              "required": true,
              "description": "Approving manager ID"
            }
          ],
          "logic": "Set expense.status = \"APPROVED\", link to budget and trigger debit"
        },
        {
          "id": "debit_budget",
          "label": "Debit Budget Line",
          "description": "Debits spent amounts from a specific budget category cap.",
          "affectedObjectTypeId": "budget_line",
          "parameters": [
            {
              "name": "debitAmount",
              "type": "number",
              "required": true,
              "description": "Amount to debit from current limit"
            }
          ],
          "logic": "Increase budget.currentSpent by debitAmount"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "CC-ENGINEERING",
          "typeId": "cost_center",
          "properties": {
            "id": "CC-ENGINEERING",
            "name": "Product Development Engineering",
            "allocatedBudget": 5000000
          }
        },
        {
          "id": "CC-MARKETING",
          "typeId": "cost_center",
          "properties": {
            "id": "CC-MARKETING",
            "name": "Global Growth Marketing",
            "allocatedBudget": 1500000
          }
        },
        {
          "id": "BUDGET-CLOUD-INFRA",
          "typeId": "budget_line",
          "properties": {
            "id": "BUDGET-CLOUD-INFRA",
            "description": "AWS & GCP Cloud Hosting Infrastructure Caps",
            "limitAmount": 1200000,
            "currentSpent": 450000
          }
        },
        {
          "id": "BUDGET-SAAS-LICENSES",
          "typeId": "budget_line",
          "properties": {
            "id": "BUDGET-SAAS-LICENSES",
            "description": "Obsidian, Slack, and Github enterprise user licenses",
            "limitAmount": 300000,
            "currentSpent": 125000
          }
        },
        {
          "id": "EXPENSE-TRAVEL-801",
          "typeId": "expense_report",
          "properties": {
            "id": "EXPENSE-TRAVEL-801",
            "claimant": "EMP-BERMAN-A",
            "amount": 14500,
            "status": "APPROVED"
          }
        },
        {
          "id": "EXPENSE-SAAS-902",
          "typeId": "expense_report",
          "properties": {
            "id": "EXPENSE-SAAS-902",
            "claimant": "EMP-BOT-AGY",
            "amount": 4200,
            "status": "PENDING"
          }
        }
      ],
      "links": [
        {
          "id": "LFB-4",
          "typeId": "cost_center_has_budget",
          "sourceInstanceId": "CC-ENGINEERING",
          "targetInstanceId": "BUDGET-CLOUD-INFRA"
        },
        {
          "id": "LFB-5",
          "typeId": "cost_center_has_budget",
          "sourceInstanceId": "CC-ENGINEERING",
          "targetInstanceId": "BUDGET-SAAS-LICENSES"
        },
        {
          "id": "LFB-6",
          "typeId": "expense_charged_to_cost_center",
          "sourceInstanceId": "EXPENSE-TRAVEL-801",
          "targetInstanceId": "CC-ENGINEERING"
        },
        {
          "id": "LFB-7",
          "typeId": "expense_charged_to_cost_center",
          "sourceInstanceId": "EXPENSE-SAAS-902",
          "targetInstanceId": "CC-ENGINEERING"
        },
        {
          "id": "LFB-8",
          "typeId": "expense_debited_from_budget",
          "sourceInstanceId": "EXPENSE-TRAVEL-801",
          "targetInstanceId": "BUDGET-SAAS-LICENSES"
        }
      ]
    }
  },
  {
    "id": "cyber-threat-stix",
    "name": "Cyber Threat Intelligence",
    "description": "Cybersecurity threat intelligence and operations ontology aligned with STIX 2.1 and UCO. Relates System Assets, Vulnerabilities, Indicators, and Threat Actors.",
    "category": "Defense",
    "ontology": {
      "objectTypes": [
        {
          "id": "threat_actor",
          "label": "Threat Actor",
          "description": "An identified malicious group or threat actor (e.g., APT29, Ransomware Syndicate).",
          "icon": "Skull",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Threat actor group name or callsign"
            },
            {
              "name": "motivation",
              "type": "string",
              "required": true,
              "description": "Primary driver: ESPIONAGE, FINANCIAL, HACKTIVISM"
            },
            {
              "name": "sophistication",
              "type": "string",
              "required": true,
              "description": "Sophistication tier: AMATEUR, ORGANIZED, STATE_SPONSORED"
            },
            {
              "name": "origin",
              "type": "string",
              "required": false,
              "description": "Suspected nation-state or region of origin"
            }
          ]
        },
        {
          "id": "indicator",
          "label": "Threat Indicator",
          "description": "An Indicator of Compromise (IoC) such as a file hash, domain, or malicious IP address.",
          "icon": "Activity",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique indicator tracker ID"
            },
            {
              "name": "type",
              "type": "string",
              "required": true,
              "description": "IoC type: IP, DOMAIN, FILE_HASH"
            },
            {
              "name": "pattern",
              "type": "string",
              "required": true,
              "description": "The specific detection pattern, e.g. file MD5 or IP CIDR"
            },
            {
              "name": "detectedAt",
              "type": "string",
              "required": true,
              "description": "UTC timestamp of initial detection event"
            }
          ]
        },
        {
          "id": "vulnerability",
          "label": "Vulnerability (CVE)",
          "description": "A documented software vulnerability indexed in the National Vulnerability Database.",
          "icon": "FileWarning",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Common Vulnerabilities and Exposures (CVE) ID"
            },
            {
              "name": "description",
              "type": "string",
              "required": true,
              "description": "Brief description of the vulnerability exploit path"
            },
            {
              "name": "severity",
              "type": "string",
              "required": true,
              "description": "NVD Severity: CRITICAL, HIGH, MEDIUM, LOW"
            },
            {
              "name": "patchStatus",
              "type": "string",
              "required": true,
              "description": "Mitigation state: UNPATCHED, PATCH_AVAILABLE, PATCHED"
            }
          ]
        },
        {
          "id": "system_asset",
          "label": "System Asset",
          "description": "A physical or virtual infrastructure asset deployed in the network.",
          "icon": "Server",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Asset hostname or primary IP address"
            },
            {
              "name": "type",
              "type": "string",
              "required": true,
              "description": "Device classification: SERVER, WORKSTATION, ROUTER"
            },
            {
              "name": "osVersion",
              "type": "string",
              "required": true,
              "description": "Operating system and kernel version"
            },
            {
              "name": "riskScore",
              "type": "number",
              "required": true,
              "description": "Aggregated threat risk score (0-100)"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "actor_targets_asset",
          "label": "targets asset",
          "sourceTypeId": "threat_actor",
          "targetTypeId": "system_asset",
          "cardinality": "many-to-many",
          "description": "Indicates threat actor groups actively target or scan specific infrastructure assets."
        },
        {
          "id": "actor_leverages_vulnerability",
          "label": "leverages",
          "sourceTypeId": "threat_actor",
          "targetTypeId": "vulnerability",
          "cardinality": "many-to-many",
          "description": "Indicates exploits weaponized or utilized by the threat actor."
        },
        {
          "id": "asset_has_vulnerability",
          "label": "vulnerable to",
          "sourceTypeId": "system_asset",
          "targetTypeId": "vulnerability",
          "cardinality": "many-to-many",
          "description": "Declares that a deployed asset contains an unpatched vulnerability."
        },
        {
          "id": "indicator_signals_threat",
          "label": "signals threat of",
          "sourceTypeId": "indicator",
          "targetTypeId": "threat_actor",
          "cardinality": "many-to-one",
          "description": "Binds specific Indicators of Compromise (IoC) to a known threat group campaign."
        },
        {
          "id": "indicator_observed_on_asset",
          "label": "observed on",
          "sourceTypeId": "indicator",
          "targetTypeId": "system_asset",
          "cardinality": "many-to-many",
          "description": "Indicates telemetry observations of malware indicators on system assets."
        }
      ],
      "actionTypes": [
        {
          "id": "quarantine_asset",
          "label": "Quarantine Infrastructure Asset",
          "description": "Isolates a system asset from network segments to halt lateral threat movements.",
          "affectedObjectTypeId": "system_asset",
          "parameters": [],
          "logic": "Set system_asset.riskScore = 0, update firewall rules"
        },
        {
          "id": "patch_vulnerability",
          "label": "Apply Patch Mitigation",
          "description": "Mitigates a vulnerability and recalculates system risk levels.",
          "affectedObjectTypeId": "vulnerability",
          "parameters": [],
          "logic": "Set vulnerability.patchStatus = \"PATCHED\", remove active vulnerable links"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "APT-29-COBALT",
          "typeId": "threat_actor",
          "properties": {
            "id": "APT-29-COBALT",
            "motivation": "ESPIONAGE",
            "sophistication": "STATE_SPONSORED",
            "origin": "Eastern Europe"
          }
        },
        {
          "id": "IOC-BEACON-IP-401",
          "typeId": "indicator",
          "properties": {
            "id": "IOC-BEACON-IP-401",
            "type": "IP",
            "pattern": "185.220.101.44",
            "detectedAt": "2026-06-02T22:15:00Z"
          }
        },
        {
          "id": "CVE-2021-44228",
          "typeId": "vulnerability",
          "properties": {
            "id": "CVE-2021-44228",
            "description": "Log4j2 JNDI Remote Code Execution (RCE)",
            "severity": "CRITICAL",
            "patchStatus": "UNPATCHED"
          }
        },
        {
          "id": "SRV-PROD-SQL-01",
          "typeId": "system_asset",
          "properties": {
            "id": "SRV-PROD-SQL-01",
            "type": "SERVER",
            "osVersion": "Ubuntu 22.04 LTS (Kernel 5.15)",
            "riskScore": 88
          }
        },
        {
          "id": "WORKSTATION-CEO",
          "typeId": "system_asset",
          "properties": {
            "id": "WORKSTATION-CEO",
            "type": "WORKSTATION",
            "osVersion": "macOS Sonoma 14.2",
            "riskScore": 12
          }
        }
      ],
      "links": [
        {
          "id": "LCS-1",
          "typeId": "actor_targets_asset",
          "sourceInstanceId": "APT-29-COBALT",
          "targetInstanceId": "SRV-PROD-SQL-01"
        },
        {
          "id": "LCS-2",
          "typeId": "actor_leverages_vulnerability",
          "sourceInstanceId": "APT-29-COBALT",
          "targetInstanceId": "CVE-2021-44228"
        },
        {
          "id": "LCS-3",
          "typeId": "asset_has_vulnerability",
          "sourceInstanceId": "SRV-PROD-SQL-01",
          "targetInstanceId": "CVE-2021-44228"
        },
        {
          "id": "LCS-4",
          "typeId": "indicator_signals_threat",
          "sourceInstanceId": "IOC-BEACON-IP-401",
          "targetInstanceId": "APT-29-COBALT"
        },
        {
          "id": "LCS-5",
          "typeId": "indicator_observed_on_asset",
          "sourceInstanceId": "IOC-BEACON-IP-401",
          "targetInstanceId": "SRV-PROD-SQL-01"
        }
      ]
    }
  },
  {
    "id": "fibo-financial-banking",
    "name": "FIBO Financial & Banking",
    "description": "Financial industry business ontology standard for banking. Represents legal entities, deposit/checking portfolios, and cleared ledger transaction streams.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "legal_entity",
          "label": "Legal Entity",
          "description": "A corporate entity or organization registered under a specific jurisdiction.",
          "icon": "Building",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique corporate registry ID"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Legal company name"
            },
            {
              "name": "jurisdiction",
              "type": "string",
              "required": true,
              "description": "Registry jurisdiction, e.g. Sweden, Delaware"
            },
            {
              "name": "leiCode",
              "type": "string",
              "required": true,
              "description": "Legal Entity Identifier"
            }
          ]
        },
        {
          "id": "financial_account",
          "label": "Financial Account",
          "description": "A corporate banking deposit or checking account holding currency.",
          "icon": "CreditCard",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Account number / IBAN code"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Account descriptive label"
            },
            {
              "name": "balance",
              "type": "number",
              "required": true,
              "description": "Current cleared balance in account currency"
            },
            {
              "name": "currency",
              "type": "string",
              "required": true,
              "description": "Account denomination, e.g. SEK, USD, EUR"
            }
          ]
        },
        {
          "id": "transaction_event",
          "label": "Bank Transaction",
          "description": "A cleared bank ledger transaction event.",
          "icon": "DollarSign",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Transaction reference sequence ID"
            },
            {
              "name": "amount",
              "type": "number",
              "required": true,
              "description": "Transaction amount"
            },
            {
              "name": "type",
              "type": "string",
              "required": true,
              "description": "Transaction ledger type: DEBIT, CREDIT"
            },
            {
              "name": "clearedAt",
              "type": "string",
              "required": true,
              "description": "UTC timestamp of cleared ledger post"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "entity_holds_account",
          "label": "holds account",
          "sourceTypeId": "legal_entity",
          "targetTypeId": "financial_account",
          "cardinality": "one-to-many",
          "description": "Indicates corporate ownership of financial bank accounts."
        },
        {
          "id": "account_logs_transaction",
          "label": "logs transaction",
          "sourceTypeId": "financial_account",
          "targetTypeId": "transaction_event",
          "cardinality": "one-to-many",
          "description": "Logs financial deposit/checking transaction history."
        }
      ],
      "actionTypes": [
        {
          "id": "post_transaction",
          "label": "Post Bank Transaction",
          "description": "Logs a new bank transaction and updates the corresponding account balance.",
          "affectedObjectTypeId": "financial_account",
          "parameters": [
            {
              "name": "amount",
              "type": "number",
              "required": true,
              "description": "Transaction amount value"
            },
            {
              "name": "type",
              "type": "string",
              "required": true,
              "description": "DEBIT or CREDIT"
            }
          ],
          "logic": "Create transaction_event, adjust financial_account.balance"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "ENTITY-THREETEN-SWEDEN",
          "typeId": "legal_entity",
          "properties": {
            "id": "ENTITY-THREETEN-SWEDEN",
            "name": "ThreeTen AB",
            "jurisdiction": "Sweden",
            "leiCode": "549300X8921UCO317600"
          }
        },
        {
          "id": "ACCT-SEB-OPERATING",
          "typeId": "financial_account",
          "properties": {
            "id": "ACCT-SEB-OPERATING",
            "name": "SEB Sweden Operating Account",
            "balance": 2450000.8,
            "currency": "SEK"
          }
        },
        {
          "id": "ACCT-SEB-PAYROLL",
          "typeId": "financial_account",
          "properties": {
            "id": "ACCT-SEB-PAYROLL",
            "name": "SEB Sweden Payroll Pool",
            "balance": 850000,
            "currency": "SEK"
          }
        },
        {
          "id": "TRX-BANK-OUT-4402",
          "typeId": "transaction_event",
          "properties": {
            "id": "TRX-BANK-OUT-4402",
            "amount": 14500,
            "type": "DEBIT",
            "clearedAt": "2026-06-02T08:12:00Z"
          }
        }
      ],
      "links": [
        {
          "id": "LFB-1",
          "typeId": "entity_holds_account",
          "sourceInstanceId": "ENTITY-THREETEN-SWEDEN",
          "targetInstanceId": "ACCT-SEB-OPERATING"
        },
        {
          "id": "LFB-2",
          "typeId": "entity_holds_account",
          "sourceInstanceId": "ENTITY-THREETEN-SWEDEN",
          "targetInstanceId": "ACCT-SEB-PAYROLL"
        },
        {
          "id": "LFB-3",
          "typeId": "account_logs_transaction",
          "sourceInstanceId": "ACCT-SEB-OPERATING",
          "targetInstanceId": "TRX-BANK-OUT-4402"
        }
      ]
    }
  },
  {
    "id": "healthcare-patient-cohort",
    "name": "Healthcare Patient Cohorts",
    "description": "Clinical patient health analysis and trial eligibility ontology. Links patients, lab findings, disease diagnoses, and clinical trials.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "patient",
          "label": "Patient",
          "description": "An anonymized patient record in the healthcare analytics network.",
          "icon": "User",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "System anonymized patient ID"
            },
            {
              "name": "age",
              "type": "number",
              "required": true,
              "description": "Patient age in years"
            },
            {
              "name": "gender",
              "type": "string",
              "required": true,
              "description": "Biological gender: M, F, OTHER"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Active status: TRACKING, DISCHARGED, CRITICAL"
            }
          ]
        },
        {
          "id": "lab_result",
          "label": "Lab Diagnostic Finding",
          "description": "Structured quantitative lab diagnostic test results (e.g., blood counts, metabolic panels).",
          "icon": "Activity",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Lab test reference ID"
            },
            {
              "name": "testName",
              "type": "string",
              "required": true,
              "description": "Type of lab: HEMOGLOBIN_A1C, CREATININE, WHITE_CELL_COUNT"
            },
            {
              "name": "readingValue",
              "type": "number",
              "required": true,
              "description": "Quantitative value of the reading"
            },
            {
              "name": "isNormal",
              "type": "boolean",
              "required": true,
              "description": "Flag showing if reading fits reference parameters"
            }
          ]
        },
        {
          "id": "clinical_trial",
          "label": "Clinical Trial",
          "description": "An active research trial studying therapy efficacy for specific disease segments.",
          "icon": "Heart",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "ClinicalTrials.gov ID"
            },
            {
              "name": "title",
              "type": "string",
              "required": true,
              "description": "Research study title"
            },
            {
              "name": "phase",
              "type": "string",
              "required": true,
              "description": "Trial phase: PHASE_1, PHASE_2, PHASE_3, PHASE_4"
            },
            {
              "name": "enrollmentTarget",
              "type": "number",
              "required": true,
              "description": "Target target population count"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "patient_underwent_lab_test",
          "label": "underwent lab test",
          "sourceTypeId": "patient",
          "targetTypeId": "lab_result",
          "cardinality": "one-to-many",
          "description": "Links the patient to their logged quantitative lab results."
        },
        {
          "id": "patient_enrolled_in_trial",
          "label": "enrolled in trial",
          "sourceTypeId": "patient",
          "targetTypeId": "clinical_trial",
          "cardinality": "many-to-many",
          "description": "Connects patient subjects to active clinical research programs."
        }
      ],
      "actionTypes": [
        {
          "id": "screen_trial_eligibility",
          "label": "Screen Trial Eligibility",
          "description": "Screens diagnostic lab markers to verify patient trial compliance parameters.",
          "affectedObjectTypeId": "patient",
          "parameters": [
            {
              "name": "trialId",
              "type": "string",
              "required": true,
              "description": "The target clinical trial ID"
            }
          ],
          "logic": "If patient lab results are abnormal, flag patient as candidate and link to trialId"
        },
        {
          "id": "flag_abnormal_lab_reading",
          "label": "Flag Critical Pathology",
          "description": "Marks a patient status as CRITICAL if a lab result is highly abnormal.",
          "affectedObjectTypeId": "lab_result",
          "parameters": [],
          "logic": "Set patient.status = \"CRITICAL\" for the linked patient object"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "PATIENT-COHORT-4022",
          "typeId": "patient",
          "properties": {
            "id": "PATIENT-COHORT-4022",
            "age": 62,
            "gender": "M",
            "status": "TRACKING"
          }
        },
        {
          "id": "PATIENT-COHORT-1109",
          "typeId": "patient",
          "properties": {
            "id": "PATIENT-COHORT-1109",
            "age": 28,
            "gender": "F",
            "status": "CRITICAL"
          }
        },
        {
          "id": "LAB-HEMO-801",
          "typeId": "lab_result",
          "properties": {
            "id": "LAB-HEMO-801",
            "testName": "HEMOGLOBIN_A1C",
            "readingValue": 8.4,
            "isNormal": false
          }
        },
        {
          "id": "LAB-CREAT-902",
          "typeId": "lab_result",
          "properties": {
            "id": "LAB-CREAT-902",
            "testName": "CREATININE",
            "readingValue": 0.9,
            "isNormal": true
          }
        },
        {
          "id": "TRIAL-DIABETES-PH3",
          "typeId": "clinical_trial",
          "properties": {
            "id": "TRIAL-DIABETES-PH3",
            "title": "Dual-Inhibitor Efficacy in Type-2 Diabetes Cohorts",
            "phase": "PHASE_3",
            "enrollmentTarget": 500
          }
        }
      ],
      "links": [
        {
          "id": "LHC-1",
          "typeId": "patient_underwent_lab_test",
          "sourceInstanceId": "PATIENT-COHORT-4022",
          "targetInstanceId": "LAB-HEMO-801"
        },
        {
          "id": "LHC-2",
          "typeId": "patient_underwent_lab_test",
          "sourceInstanceId": "PATIENT-COHORT-1109",
          "targetInstanceId": "LAB-CREAT-902"
        },
        {
          "id": "LHC-3",
          "typeId": "patient_enrolled_in_trial",
          "sourceInstanceId": "PATIENT-COHORT-4022",
          "targetInstanceId": "TRIAL-DIABETES-PH3"
        }
      ]
    }
  },
  {
    "id": "industrial-manufacturing",
    "name": "Industrial Manufacturing",
    "description": "Ontology representing industrial manufacturing operations, detailing production plants, assembly lines, physical machinery, and IoT machine telemetry.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "manufacturing_plant",
          "label": "Manufacturing Plant",
          "description": "A physical factory housing assembly lines and manufacturing infrastructure.",
          "icon": "Factory",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique factory identifier"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Plant display name"
            },
            {
              "name": "location",
              "type": "string",
              "required": true,
              "description": "City and country location"
            },
            {
              "name": "capacityKW",
              "type": "number",
              "required": true,
              "description": "Power grid capacity rating in kW"
            }
          ]
        },
        {
          "id": "production_line",
          "label": "Production Line",
          "description": "An assembly line sequence inside a plant configured for specific tasks.",
          "icon": "Workflow",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Line identifier"
            },
            {
              "name": "lineNumber",
              "type": "number",
              "required": true,
              "description": "Physical line station number"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Line state: RUNNING, STOPPED, MAINTENANCE"
            },
            {
              "name": "cycleTimeSeconds",
              "type": "number",
              "required": true,
              "description": "Average unit assembly cycle time in seconds"
            }
          ]
        },
        {
          "id": "machine_asset",
          "label": "Machine Asset",
          "description": "Physical industrial machinery operating on a production line.",
          "icon": "Cpu",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Serial number asset ID"
            },
            {
              "name": "model",
              "type": "string",
              "required": true,
              "description": "Manufacturer model type"
            },
            {
              "name": "vibrationHz",
              "type": "number",
              "required": true,
              "description": "Vibration frequency sensor telemetry"
            },
            {
              "name": "temperatureC",
              "type": "number",
              "required": true,
              "description": "Core operating temperature"
            }
          ]
        },
        {
          "id": "telemetry_alert",
          "label": "Telemetry Alert",
          "description": "An IoT telemetry anomaly notification flagged by machine sensors.",
          "icon": "RadioTower",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Alert log event code"
            },
            {
              "name": "severity",
              "type": "string",
              "required": true,
              "description": "Severity tier: INFO, WARNING, CRITICAL"
            },
            {
              "name": "anomalyType",
              "type": "string",
              "required": true,
              "description": "Fault classification: OVERHEAT, VIBRATION_SPIKE, POWER_DROP"
            },
            {
              "name": "timestamp",
              "type": "string",
              "required": true,
              "description": "Telemetry event timestamp"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "plant_houses_line",
          "label": "houses production line",
          "sourceTypeId": "manufacturing_plant",
          "targetTypeId": "production_line",
          "cardinality": "one-to-many",
          "description": "Links the factory plant to its internal assembly lines."
        },
        {
          "id": "line_includes_machine",
          "label": "incorporates machine",
          "sourceTypeId": "production_line",
          "targetTypeId": "machine_asset",
          "cardinality": "one-to-many",
          "description": "Identifies machinery assigned to operate on an assembly line station."
        },
        {
          "id": "machine_triggers_alert",
          "label": "triggers warning alert",
          "sourceTypeId": "machine_asset",
          "targetTypeId": "telemetry_alert",
          "cardinality": "one-to-many",
          "description": "Binds sensor fault warnings to the specific offending machine."
        }
      ],
      "actionTypes": [
        {
          "id": "halt_production_line",
          "label": "Halt Production Line",
          "description": "Establishes a safety pause on a production line due to critical telemetry warnings.",
          "affectedObjectTypeId": "production_line",
          "parameters": [
            {
              "name": "reason",
              "type": "string",
              "required": true,
              "description": "Halt trigger reason classification"
            },
            {
              "name": "alertId",
              "type": "string",
              "required": true,
              "description": "Associated telemetry anomaly ID"
            }
          ],
          "logic": "Set production_line.status = \"STOPPED\", flag active line safety incident"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "PLANT-DETROIT",
          "typeId": "manufacturing_plant",
          "properties": {
            "id": "PLANT-DETROIT",
            "name": "Detroit Heavy Assembly",
            "location": "Detroit, USA",
            "capacityKW": 25000
          }
        },
        {
          "id": "LINE-ASSEMBLY-1",
          "typeId": "production_line",
          "properties": {
            "id": "LINE-ASSEMBLY-1",
            "lineNumber": 1,
            "status": "RUNNING",
            "cycleTimeSeconds": 48
          }
        },
        {
          "id": "MACH-ROBOTIC-ARM",
          "typeId": "machine_asset",
          "properties": {
            "id": "MACH-ROBOTIC-ARM",
            "model": "Kuka Cybertech 120",
            "vibrationHz": 64.2,
            "temperatureC": 82.5
          }
        },
        {
          "id": "ALERT-OVERHEAT-992",
          "typeId": "telemetry_alert",
          "properties": {
            "id": "ALERT-OVERHEAT-992",
            "severity": "CRITICAL",
            "anomalyType": "OVERHEAT",
            "timestamp": "2026-06-03T11:45:00Z"
          }
        }
      ],
      "links": [
        {
          "id": "ML-1",
          "typeId": "plant_houses_line",
          "sourceInstanceId": "PLANT-DETROIT",
          "targetInstanceId": "LINE-ASSEMBLY-1"
        },
        {
          "id": "ML-2",
          "typeId": "line_includes_machine",
          "sourceInstanceId": "LINE-ASSEMBLY-1",
          "targetInstanceId": "MACH-ROBOTIC-ARM"
        },
        {
          "id": "ML-3",
          "typeId": "machine_triggers_alert",
          "sourceInstanceId": "MACH-ROBOTIC-ARM",
          "targetInstanceId": "ALERT-OVERHEAT-992"
        }
      ]
    }
  },
  {
    "id": "industrial-supply-chain",
    "name": "Industrial Supply Chain",
    "description": "Ontology representing industrial supply chain logistics, detailing regional supply hubs, contract carriers, freight shipments, and supply orders.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "supply_hub",
          "label": "Supply Hub",
          "description": "A distribution warehouse storing inventory for shipping transit.",
          "icon": "Warehouse",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique hub location code"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Hub name"
            },
            {
              "name": "storageCapacitySQFT",
              "type": "number",
              "required": true,
              "description": "Total warehouse capacity in square feet"
            },
            {
              "name": "location",
              "type": "string",
              "required": true,
              "description": "City and region"
            }
          ]
        },
        {
          "id": "carrier_partner",
          "label": "Carrier Partner",
          "description": "A logistics freight carrier managing transport distribution cargo.",
          "icon": "Truck",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique carrier registration number"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Company name"
            },
            {
              "name": "fleetSize",
              "type": "number",
              "required": true,
              "description": "Number of operating logistics trucks/planes"
            },
            {
              "name": "rating",
              "type": "number",
              "required": true,
              "description": "Carrier SLA service rating (0.0 to 5.0)"
            }
          ]
        },
        {
          "id": "freight_shipment",
          "label": "Freight Shipment",
          "description": "A shipping consignment containing orders routed across transit corridors.",
          "icon": "Milestone",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Waybill consignment tracking number"
            },
            {
              "name": "freightType",
              "type": "string",
              "required": true,
              "description": "Consignment transit mode: SEA, AIR, RAIL, ROAD"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Cargo transit state: LOADING, EN_ROUTE, DELIVERED, DETAINED"
            },
            {
              "name": "estimatedCostUSD",
              "type": "number",
              "required": true,
              "description": "Transport carriage cost"
            }
          ]
        },
        {
          "id": "supply_order",
          "label": "Supply Order",
          "description": "A commercial order documenting parts purchased for inventory replenishment.",
          "icon": "ShoppingCart",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Purchase order number"
            },
            {
              "name": "orderValue",
              "type": "number",
              "required": true,
              "description": "Order financial valuation in USD"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Order replenishment state: PENDING, DISPATCHED, COMPLETED"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "hub_dispatches_freight",
          "label": "dispatches freight",
          "sourceTypeId": "supply_hub",
          "targetTypeId": "freight_shipment",
          "cardinality": "one-to-many",
          "description": "Tracks which supply hub staged and shipped a consignment."
        },
        {
          "id": "carrier_transports_freight",
          "label": "transports shipment cargo",
          "sourceTypeId": "carrier_partner",
          "targetTypeId": "freight_shipment",
          "cardinality": "one-to-many",
          "description": "Binds the carrier partner contracted to deliver the consignment."
        },
        {
          "id": "freight_contains_order",
          "label": "contains supply order",
          "sourceTypeId": "freight_shipment",
          "targetTypeId": "supply_order",
          "cardinality": "many-to-many",
          "description": "Links the freight consignment to the commercial replenishment orders."
        }
      ],
      "actionTypes": [
        {
          "id": "dispatch_consignment",
          "label": "Dispatch Freight Consignment",
          "description": "Initiates transit of a staged freight consignment from a supply hub.",
          "affectedObjectTypeId": "freight_shipment",
          "parameters": [
            {
              "name": "carrierId",
              "type": "string",
              "required": true,
              "description": "Carrier ID contracted for transit"
            },
            {
              "name": "freightId",
              "type": "string",
              "required": true,
              "description": " consigment waybill ID to dispatch"
            }
          ],
          "logic": "Set freight_shipment.status = \"EN_ROUTE\", register transit tracking event"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "HUB-ROTTERDAM",
          "typeId": "supply_hub",
          "properties": {
            "id": "HUB-ROTTERDAM",
            "name": "Rotterdam Euro Staging Hub",
            "storageCapacitySQFT": 450000,
            "location": "Rotterdam, NL"
          }
        },
        {
          "id": "CARRIER-DHL-GLOBAL",
          "typeId": "carrier_partner",
          "properties": {
            "id": "CARRIER-DHL-GLOBAL",
            "name": "DHL Express Global",
            "fleetSize": 12500,
            "rating": 4.7
          }
        },
        {
          "id": "FR-WAYBILL-5501",
          "typeId": "freight_shipment",
          "properties": {
            "id": "FR-WAYBILL-5501",
            "freightType": "SEA",
            "status": "LOADING",
            "estimatedCostUSD": 14500
          }
        },
        {
          "id": "SUPP-ORD-1192",
          "typeId": "supply_order",
          "properties": {
            "id": "SUPP-ORD-1192",
            "orderValue": 185000,
            "status": "PENDING"
          }
        }
      ],
      "links": [
        {
          "id": "SL-1",
          "typeId": "hub_dispatches_freight",
          "sourceInstanceId": "HUB-ROTTERDAM",
          "targetInstanceId": "FR-WAYBILL-5501"
        },
        {
          "id": "SL-2",
          "typeId": "carrier_transports_freight",
          "sourceInstanceId": "CARRIER-DHL-GLOBAL",
          "targetInstanceId": "FR-WAYBILL-5501"
        },
        {
          "id": "SL-3",
          "typeId": "freight_contains_order",
          "sourceInstanceId": "FR-WAYBILL-5501",
          "targetInstanceId": "SUPP-ORD-1192"
        }
      ]
    }
  },
  {
    "id": "oem-automotive-distribution",
    "name": "OEM Automotive Distribution",
    "description": "Ontology representing OEM vehicle logistics, regional staging yards, finished vehicle digital twins, dealer showrooms, and showroom sales agreements.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "distribution_staging_yard",
          "label": "Staging Yard",
          "description": "A regional OEM storage yard where finished vehicles off-loaded from factories are staged.",
          "icon": "Grid",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique yard code"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Yard staging name"
            },
            {
              "name": "region",
              "type": "string",
              "required": true,
              "description": "Staging territory area"
            },
            {
              "name": "activeVehiclesCount",
              "type": "number",
              "required": true,
              "description": "Total vehicle twins currently in staging yard"
            }
          ]
        },
        {
          "id": "automotive_twin",
          "label": "Automotive Twin",
          "description": "A digital twin representation of a finished manufactured vehicle.",
          "icon": "Car",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Vehicle internal asset ID"
            },
            {
              "name": "vinCode",
              "type": "string",
              "required": true,
              "description": "Vehicle Identification Number (VIN)"
            },
            {
              "name": "modelVariant",
              "type": "string",
              "required": true,
              "description": "Model line variant code"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Twin state: STAGED, ALLOCATED, IN_TRANSIT, SOLD"
            }
          ]
        },
        {
          "id": "dealer_showroom",
          "label": "Dealer Showroom",
          "description": "A franchised retail dealership showroom authorized to sell vehicles.",
          "icon": "Home",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Franchise dealership ID"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Store location name"
            },
            {
              "name": "region",
              "type": "string",
              "required": true,
              "description": "Dealership sales region"
            },
            {
              "name": "salesQuotaYearly",
              "type": "number",
              "required": true,
              "description": "Yearly target sales quota in units"
            }
          ]
        },
        {
          "id": "sales_deal",
          "label": "Sales Deal",
          "description": "A customer sales agreement detailing vehicle transfer transactions.",
          "icon": "FileSpreadsheet",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Sales agreement serial code"
            },
            {
              "name": "saleAmount",
              "type": "number",
              "required": true,
              "description": "Final customer purchase price"
            },
            {
              "name": "saleDate",
              "type": "string",
              "required": true,
              "description": "Date of transaction completion"
            },
            {
              "name": "commissionEarned",
              "type": "number",
              "required": true,
              "description": "Dealership sales commission in USD"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "yard_stages_vehicle",
          "label": "stages vehicle",
          "sourceTypeId": "distribution_staging_yard",
          "targetTypeId": "automotive_twin",
          "cardinality": "one-to-many",
          "description": "Identifies the OEM staging yard currently storing a vehicle digital twin."
        },
        {
          "id": "dealer_holds_vehicle",
          "label": "holds inventory vehicle",
          "sourceTypeId": "dealer_showroom",
          "targetTypeId": "automotive_twin",
          "cardinality": "one-to-many",
          "description": "Maps allocated vehicle twins present in the showroom inventory."
        },
        {
          "id": "dealer_closes_deal",
          "label": "closes sales deal",
          "sourceTypeId": "dealer_showroom",
          "targetTypeId": "sales_deal",
          "cardinality": "one-to-many",
          "description": "Connects the dealership store to completed customer sale transactions."
        },
        {
          "id": "deal_includes_vehicle",
          "label": "transacts vehicle twin",
          "sourceTypeId": "sales_deal",
          "targetTypeId": "automotive_twin",
          "cardinality": "one-to-one",
          "description": "Specifies which specific vehicle twin was purchased in the deal."
        }
      ],
      "actionTypes": [
        {
          "id": "allocate_to_showroom",
          "label": "Allocate Vehicle to Showroom",
          "description": "Allocates a staged vehicle twin from an OEM yard to dealership showroom stock.",
          "affectedObjectTypeId": "automotive_twin",
          "parameters": [
            {
              "name": "dealerId",
              "type": "string",
              "required": true,
              "description": "Dealership franchise destination ID"
            },
            {
              "name": "vehicleVin",
              "type": "string",
              "required": true,
              "description": "VIN of the carriage vehicle"
            }
          ],
          "logic": "Set automotive_twin.status = \"ALLOCATED\", link dealer_showroom to automotive_twin"
        },
        {
          "id": "finalize_vehicle_sale",
          "label": "Finalize Vehicle Sale",
          "description": "Completes customer purchase, closing the sales deal and updating vehicle status.",
          "affectedObjectTypeId": "sales_deal",
          "parameters": [
            {
              "name": "dealValue",
              "type": "number",
              "required": true,
              "description": "Total sales price"
            },
            {
              "name": "vinCode",
              "type": "string",
              "required": true,
              "description": "VIN code of sold vehicle"
            }
          ],
          "logic": "Create sales_deal, set automotive_twin.status = \"SOLD\", link sales_deal to automotive_twin"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "YARD-DETROIT-WEST",
          "typeId": "distribution_staging_yard",
          "properties": {
            "id": "YARD-DETROIT-WEST",
            "name": "Detroit West OEM Transit Lot",
            "region": "US Midwest",
            "activeVehiclesCount": 1420
          }
        },
        {
          "id": "VEH-VIN-9901A2",
          "typeId": "automotive_twin",
          "properties": {
            "id": "VEH-VIN-9901A2",
            "vinCode": "1VWBA71X8GC889021",
            "modelVariant": "EV-SEDAN-SPORT-S",
            "status": "STAGED"
          }
        },
        {
          "id": "SHOWROOM-CHICAGO",
          "typeId": "dealer_showroom",
          "properties": {
            "id": "SHOWROOM-CHICAGO",
            "name": "Metro Chicago Auto Gallery",
            "region": "Illinois Midwest",
            "salesQuotaYearly": 450
          }
        },
        {
          "id": "DEAL-CONTRACT-8012",
          "typeId": "sales_deal",
          "properties": {
            "id": "DEAL-CONTRACT-8012",
            "saleAmount": 64500,
            "saleDate": "2026-06-03",
            "commissionEarned": 3225
          }
        }
      ],
      "links": [
        {
          "id": "ADL-1",
          "typeId": "yard_stages_vehicle",
          "sourceInstanceId": "YARD-DETROIT-WEST",
          "targetInstanceId": "VEH-VIN-9901A2"
        }
      ]
    }
  },
  {
    "id": "oem-parts-supply",
    "name": "OEM Parts Supply",
    "description": "Ontology representing OEM Tier-1 parts suppliers, component part catalog SKUs, procurement pricing contracts, and quality audit compliance records.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "parts_supplier",
          "label": "Parts Supplier",
          "description": "A Tier-1 supplier manufacturer providing catalog components to OEM factory operations.",
          "icon": "Hammer",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Supplier system registration code"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Supplier display name"
            },
            {
              "name": "partCategory",
              "type": "string",
              "required": true,
              "description": "Category: Powertrain, Electronics, Chassis, Interior"
            },
            {
              "name": "complianceStatus",
              "type": "string",
              "required": true,
              "description": "Audit compliance status: APPROVED, PROBATION, SUSPENDED"
            }
          ]
        },
        {
          "id": "part_sku",
          "label": "Part SKU",
          "description": "An individual component part catalog item sourced from suppliers.",
          "icon": "Settings",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique SKU part number"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Part item name"
            },
            {
              "name": "unitPriceUSD",
              "type": "number",
              "required": true,
              "description": "Sourced unit contract price"
            },
            {
              "name": "stockLevel",
              "type": "number",
              "required": true,
              "description": "Current active warehouse stock units"
            }
          ]
        },
        {
          "id": "procurement_contract",
          "label": "Procurement Contract",
          "description": "A legally binding supply contract specifying catalog pricing and SLA times.",
          "icon": "FileSignature",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Contract registry code"
            },
            {
              "name": "contractValue",
              "type": "number",
              "required": true,
              "description": "Total contract valuation in USD"
            },
            {
              "name": "effectiveDate",
              "type": "string",
              "required": true,
              "description": "Contract execution start date"
            },
            {
              "name": "leadTimeSLA",
              "type": "number",
              "required": true,
              "description": "Guaranteed shipment SLA lead time in days"
            }
          ]
        },
        {
          "id": "quality_audit",
          "label": "Quality Audit",
          "description": "An audit log scoring supplier defect rates and compliance reviews.",
          "icon": "ShieldAlert",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Audit record serial code"
            },
            {
              "name": "defectRatePercentage",
              "type": "number",
              "required": true,
              "description": "Defect rate percentage observed"
            },
            {
              "name": "passedCheck",
              "type": "boolean",
              "required": true,
              "description": "Audit outcome pass confirmation"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "supplier_furnishes_sku",
          "label": "furnishes SKU component",
          "sourceTypeId": "parts_supplier",
          "targetTypeId": "part_sku",
          "cardinality": "one-to-many",
          "description": "Details which part SKU is supplied by which parts supplier."
        },
        {
          "id": "contract_governs_sku",
          "label": "governs SKU pricing",
          "sourceTypeId": "procurement_contract",
          "targetTypeId": "part_sku",
          "cardinality": "many-to-many",
          "description": "Binds part SKUs to the active procurement contract governing terms."
        },
        {
          "id": "supplier_bound_by_contract",
          "label": "is bound by contract",
          "sourceTypeId": "parts_supplier",
          "targetTypeId": "procurement_contract",
          "cardinality": "one-to-many",
          "description": "Links the parts supplier to their active legal contracts."
        },
        {
          "id": "audit_reviews_supplier",
          "label": "audits supplier compliance",
          "sourceTypeId": "quality_audit",
          "targetTypeId": "parts_supplier",
          "cardinality": "one-to-many",
          "description": "Binds the quality audit check record to the evaluated supplier."
        }
      ],
      "actionTypes": [
        {
          "id": "flag_audit_failure",
          "label": "Flag Audit Failure",
          "description": "Registers an audit failure warning, placing a supplier on compliance probation.",
          "affectedObjectTypeId": "parts_supplier",
          "parameters": [
            {
              "name": "auditId",
              "type": "string",
              "required": true,
              "description": "Failed quality audit ID code"
            }
          ],
          "logic": "Set parts_supplier.complianceStatus = \"PROBATION\", trigger parts supply compliance exception alert"
        },
        {
          "id": "execute_procurement_deal",
          "label": "Execute Procurement Deal",
          "description": "Saves and signs a new procurement contract agreement with a parts supplier.",
          "affectedObjectTypeId": "procurement_contract",
          "parameters": [
            {
              "name": "supplierId",
              "type": "string",
              "required": true,
              "description": "Contracting parts supplier ID"
            },
            {
              "name": "valuation",
              "type": "number",
              "required": true,
              "description": "Purchase commitment valuation"
            }
          ],
          "logic": "Create procurement_contract, link parts_supplier to procurement_contract"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "SUPP-TOYODA-GOSI",
          "typeId": "parts_supplier",
          "properties": {
            "id": "SUPP-TOYODA-GOSI",
            "name": "Toyoda Gosei Parts Ltd",
            "partCategory": "Powertrain",
            "complianceStatus": "APPROVED"
          }
        },
        {
          "id": "SKU-PISTON-301",
          "typeId": "part_sku",
          "properties": {
            "id": "SKU-PISTON-301",
            "name": "Forged Aluminum Engine Piston",
            "unitPriceUSD": 85,
            "stockLevel": 6400
          }
        },
        {
          "id": "CONTR-Procure-9912",
          "typeId": "procurement_contract",
          "properties": {
            "id": "CONTR-Procure-9912",
            "contractValue": 1250000,
            "effectiveDate": "2026-05-01",
            "leadTimeSLA": 5
          }
        },
        {
          "id": "AUDIT-2026-Q1-TG",
          "typeId": "quality_audit",
          "properties": {
            "id": "AUDIT-2026-Q1-TG",
            "defectRatePercentage": 0.04,
            "passedCheck": true
          }
        }
      ],
      "links": [
        {
          "id": "PSL-1",
          "typeId": "supplier_furnishes_sku",
          "sourceInstanceId": "SUPP-TOYODA-GOSI",
          "targetInstanceId": "SKU-PISTON-301"
        },
        {
          "id": "PSL-2",
          "typeId": "contract_governs_sku",
          "sourceInstanceId": "CONTR-Procure-9912",
          "targetInstanceId": "SKU-PISTON-301"
        },
        {
          "id": "PSL-3",
          "typeId": "supplier_bound_by_contract",
          "sourceInstanceId": "SUPP-TOYODA-GOSI",
          "targetInstanceId": "CONTR-Procure-9912"
        },
        {
          "id": "PSL-4",
          "typeId": "audit_reviews_supplier",
          "sourceInstanceId": "AUDIT-2026-Q1-TG",
          "targetInstanceId": "SUPP-TOYODA-GOSI"
        }
      ]
    }
  },
  {
    "id": "palantir-foundry-erp",
    "name": "Foundry Enterprise ERP",
    "description": "Enterprise resource planning and logistics ontology inspired by Palantir Foundry. Manages digital twins of Customers, Orders, Products, and Warehouses.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "customer",
          "label": "Customer",
          "description": "A commercial enterprise purchasing products under custom contracts.",
          "icon": "User",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique customer identifier"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Company name"
            },
            {
              "name": "country",
              "type": "string",
              "required": true,
              "description": "Base country of operations"
            },
            {
              "name": "tier",
              "type": "string",
              "required": true,
              "description": "Account Tier: PLATINUM, GOLD, SILVER"
            },
            {
              "name": "lifetimeValue",
              "type": "number",
              "required": true,
              "description": "Aggregated lifetime spend in USD"
            }
          ]
        },
        {
          "id": "purchase_order",
          "label": "Purchase Order",
          "description": "A transaction record documenting goods purchased, statuses, and values.",
          "icon": "ShoppingCart",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "System order number"
            },
            {
              "name": "orderDate",
              "type": "string",
              "required": true,
              "description": "Date of order creation"
            },
            {
              "name": "totalAmount",
              "type": "number",
              "required": true,
              "description": "Total purchase amount in USD"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Order lifecycle: PENDING, SHIPPED, DELIVERED, DELAYED"
            }
          ]
        },
        {
          "id": "product",
          "label": "Inventory Product",
          "description": "A stocked catalog product sold by the enterprise.",
          "icon": "Package",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique SKU code"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Product label"
            },
            {
              "name": "category",
              "type": "string",
              "required": true,
              "description": "Product category vertical"
            },
            {
              "name": "price",
              "type": "number",
              "required": true,
              "description": "Retail price in USD"
            },
            {
              "name": "stockLevel",
              "type": "number",
              "required": true,
              "description": "Current warehouse stock count"
            }
          ]
        },
        {
          "id": "warehouse",
          "label": "Fulfillment Warehouse",
          "description": "A physical distribution center holding product inventories.",
          "icon": "Home",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Warehouse hub abbreviation"
            },
            {
              "name": "location",
              "type": "string",
              "required": true,
              "description": "City and state/region"
            },
            {
              "name": "capacity",
              "type": "number",
              "required": true,
              "description": "Square footage storage capacity"
            },
            {
              "name": "efficiencyIndex",
              "type": "number",
              "required": true,
              "description": "Operational efficiency score (0-100)"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "customer_placed_order",
          "label": "placed order",
          "sourceTypeId": "customer",
          "targetTypeId": "purchase_order",
          "cardinality": "one-to-many",
          "description": "Connects the ordering customer to the generated purchase order."
        },
        {
          "id": "order_contains_product",
          "label": "contains product",
          "sourceTypeId": "purchase_order",
          "targetTypeId": "product",
          "cardinality": "many-to-many",
          "description": "Lines items indicating which products constitute a purchase order."
        },
        {
          "id": "order_fulfilled_by_warehouse",
          "label": "fulfilled by",
          "sourceTypeId": "purchase_order",
          "targetTypeId": "warehouse",
          "cardinality": "many-to-one",
          "description": "Denotes the physical logistics source fulfilling a purchase order."
        }
      ],
      "actionTypes": [
        {
          "id": "submit_customer_order",
          "label": "Submit Customer Order",
          "description": "Creates a new pending order associated with a customer.",
          "affectedObjectTypeId": "purchase_order",
          "parameters": [
            {
              "name": "customerId",
              "type": "string",
              "required": true,
              "description": "ID of purchasing customer"
            },
            {
              "name": "orderValue",
              "type": "number",
              "required": true,
              "description": "Valuation of order"
            }
          ],
          "logic": "Create order object, set order.status = \"PENDING\", link customer to order"
        },
        {
          "id": "route_to_warehouse",
          "label": "Route to Logistics Hub",
          "description": "Assigns an order to the closest optimal warehouse for picking and packing.",
          "affectedObjectTypeId": "purchase_order",
          "parameters": [
            {
              "name": "warehouseId",
              "type": "string",
              "required": true,
              "description": "Fulfillment warehouse ID"
            }
          ],
          "logic": "Link order to warehouseId, set order.status = \"SHIPPED\""
        },
        {
          "id": "flag_delayed_order",
          "label": "Flag Order Delay",
          "description": "Applies a delayed marker to an order due to supply chain complications.",
          "affectedObjectTypeId": "purchase_order",
          "parameters": [
            {
              "name": "reason",
              "type": "string",
              "required": true,
              "description": "Reason for shipment exception"
            }
          ],
          "logic": "Set order.status = \"DELAYED\", append operational delay log"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "CUST-APEX",
          "typeId": "customer",
          "properties": {
            "id": "CUST-APEX",
            "name": "Apex Global Industries",
            "country": "USA",
            "tier": "PLATINUM",
            "lifetimeValue": 1250000
          }
        },
        {
          "id": "CUST-NORDIC",
          "typeId": "customer",
          "properties": {
            "id": "CUST-NORDIC",
            "name": "Nordic Logistics Group",
            "country": "Sweden",
            "tier": "GOLD",
            "lifetimeValue": 680000
          }
        },
        {
          "id": "CUST-TECTONIC",
          "typeId": "customer",
          "properties": {
            "id": "CUST-TECTONIC",
            "name": "Tectonic Builders Ltd",
            "country": "Japan",
            "tier": "SILVER",
            "lifetimeValue": 240000
          }
        },
        {
          "id": "ORD-98001",
          "typeId": "purchase_order",
          "properties": {
            "id": "ORD-98001",
            "orderDate": "2026-05-28",
            "totalAmount": 185000,
            "status": "DELAYED"
          }
        },
        {
          "id": "ORD-98002",
          "typeId": "purchase_order",
          "properties": {
            "id": "ORD-98002",
            "orderDate": "2026-06-01",
            "totalAmount": 42000,
            "status": "SHIPPED"
          }
        },
        {
          "id": "ORD-98003",
          "typeId": "purchase_order",
          "properties": {
            "id": "ORD-98003",
            "orderDate": "2026-06-02",
            "totalAmount": 9500,
            "status": "PENDING"
          }
        },
        {
          "id": "PROD-NANO-X",
          "typeId": "product",
          "properties": {
            "id": "PROD-NANO-X",
            "name": "NanoProcessor Core X",
            "category": "Electronics",
            "price": 2500,
            "stockLevel": 14
          }
        },
        {
          "id": "PROD-FIBER-MAX",
          "typeId": "product",
          "properties": {
            "id": "PROD-FIBER-MAX",
            "name": "OpticFiber Max-Spool",
            "category": "Infrastructure",
            "price": 450,
            "stockLevel": 120
          }
        },
        {
          "id": "WH-WEST-COAST",
          "typeId": "warehouse",
          "properties": {
            "id": "WH-WEST-COAST",
            "location": "Seattle, WA",
            "capacity": 250000,
            "efficiencyIndex": 92
          }
        },
        {
          "id": "WH-EU-EAST",
          "typeId": "warehouse",
          "properties": {
            "id": "WH-EU-EAST",
            "location": "Rotterdam, NL",
            "capacity": 500000,
            "efficiencyIndex": 88
          }
        }
      ],
      "links": [
        {
          "id": "LE-1",
          "typeId": "customer_placed_order",
          "sourceInstanceId": "CUST-APEX",
          "targetInstanceId": "ORD-98001"
        },
        {
          "id": "LE-2",
          "typeId": "customer_placed_order",
          "sourceInstanceId": "CUST-NORDIC",
          "targetInstanceId": "ORD-98002"
        },
        {
          "id": "LE-3",
          "typeId": "customer_placed_order",
          "sourceInstanceId": "CUST-TECTONIC",
          "targetInstanceId": "ORD-98003"
        },
        {
          "id": "LE-4",
          "typeId": "order_contains_product",
          "sourceInstanceId": "ORD-98001",
          "targetInstanceId": "PROD-NANO-X"
        },
        {
          "id": "LE-5",
          "typeId": "order_contains_product",
          "sourceInstanceId": "ORD-98002",
          "targetInstanceId": "PROD-FIBER-MAX"
        },
        {
          "id": "LE-6",
          "typeId": "order_fulfilled_by_warehouse",
          "sourceInstanceId": "ORD-98001",
          "targetInstanceId": "WH-WEST-COAST"
        },
        {
          "id": "LE-7",
          "typeId": "order_fulfilled_by_warehouse",
          "sourceInstanceId": "ORD-98002",
          "targetInstanceId": "WH-EU-EAST"
        }
      ]
    }
  },
  {
    "id": "smart-city-iot",
    "name": "Smart City & IoT",
    "description": "IoT network and building automation ontology. Relates Buildings, Sensors, and Maintenance Tickets to automate smart real estate operations.",
    "category": "IoT",
    "ontology": {
      "objectTypes": [
        {
          "id": "building",
          "label": "Smart Building",
          "description": "A managed high-rise building equipped with centralized BMS sensors.",
          "icon": "Building",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Building standard code"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Commercial building name"
            },
            {
              "name": "floors",
              "type": "number",
              "required": true,
              "description": "Total floors count"
            },
            {
              "name": "energyRating",
              "type": "string",
              "required": true,
              "description": "Sustainability tier: LEED_PLATINUM, LEED_GOLD, LEED_SILVER"
            },
            {
              "name": "occupancy",
              "type": "number",
              "required": true,
              "description": "Current human occupancy percentage"
            }
          ]
        },
        {
          "id": "sensor",
          "label": "IoT Sensor",
          "description": "A physical micro-controller hardware node logging system metrics.",
          "icon": "Radio",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Sensor hardware MAC/ID"
            },
            {
              "name": "type",
              "type": "string",
              "required": true,
              "description": "Sensed attribute: TEMPERATURE, CO2, HUMIDITY, OCCUPANCY"
            },
            {
              "name": "currentReading",
              "type": "number",
              "required": true,
              "description": "Latest telemetry value logged"
            },
            {
              "name": "batteryLevel",
              "type": "number",
              "required": true,
              "description": "Battery health percentage"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Device state: ONLINE, OFFLINE, ALARM"
            }
          ]
        },
        {
          "id": "ticket",
          "label": "Maintenance Ticket",
          "description": "An operational work ticket dispatched to field engineers for building repairs.",
          "icon": "Wrench",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Ticket reference ID"
            },
            {
              "name": "priority",
              "type": "string",
              "required": true,
              "description": "Escalation rating: CRITICAL, HIGH, MEDIUM, LOW"
            },
            {
              "name": "description",
              "type": "string",
              "required": true,
              "description": "Problem summary report"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Resolution progress: OPEN, ASSIGNED, RESOLVED"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "building_contains_sensor",
          "label": "contains sensor",
          "sourceTypeId": "building",
          "targetTypeId": "sensor",
          "cardinality": "one-to-many",
          "description": "Identifies the physical layout location of an IoT sensor."
        },
        {
          "id": "sensor_triggers_ticket",
          "label": "triggers ticket",
          "sourceTypeId": "sensor",
          "targetTypeId": "ticket",
          "cardinality": "one-to-many",
          "description": "Represents a hardware telemetry alert spawning a facilities ticket."
        }
      ],
      "actionTypes": [
        {
          "id": "dispatch_technician",
          "label": "Dispatch Technician",
          "description": "Locks in a maintenance ticket and routes it to an active engineer.",
          "affectedObjectTypeId": "ticket",
          "parameters": [
            {
              "name": "technicianId",
              "type": "string",
              "required": true,
              "description": "Assigned field engineer ID"
            }
          ],
          "logic": "Set ticket.status = \"ASSIGNED\""
        },
        {
          "id": "force_device_reboot",
          "label": "Force Over-The-Air Reboot",
          "description": "Broadcasts a remote OTA reboot signal to flash sensor cache and reconnect.",
          "affectedObjectTypeId": "sensor",
          "parameters": [],
          "logic": "Set sensor.status = \"ONLINE\", reset reading"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "BLDG-ONE",
          "typeId": "building",
          "properties": {
            "id": "BLDG-ONE",
            "name": "One World Plaza",
            "floors": 42,
            "energyRating": "LEED_PLATINUM",
            "occupancy": 81
          }
        },
        {
          "id": "BLDG-METRO",
          "typeId": "building",
          "properties": {
            "id": "BLDG-METRO",
            "name": "Metro Innovation Center",
            "floors": 12,
            "energyRating": "LEED_GOLD",
            "occupancy": 64
          }
        },
        {
          "id": "SN-TEMP-101",
          "typeId": "sensor",
          "properties": {
            "id": "SN-TEMP-101",
            "type": "TEMPERATURE",
            "currentReading": 26.8,
            "batteryLevel": 94,
            "status": "ALARM"
          }
        },
        {
          "id": "SN-CO2-402",
          "typeId": "sensor",
          "properties": {
            "id": "SN-CO2-402",
            "type": "CO2",
            "currentReading": 410,
            "batteryLevel": 18,
            "status": "ONLINE"
          }
        },
        {
          "id": "SN-TEMP-202",
          "typeId": "sensor",
          "properties": {
            "id": "SN-TEMP-202",
            "type": "TEMPERATURE",
            "currentReading": 21.4,
            "batteryLevel": 75,
            "status": "ONLINE"
          }
        },
        {
          "id": "TCKT-909",
          "typeId": "ticket",
          "properties": {
            "id": "TCKT-909",
            "priority": "HIGH",
            "description": "HVAC Cooling loop failure reported on Floor 14.",
            "status": "OPEN"
          }
        }
      ],
      "links": [
        {
          "id": "LI-1",
          "typeId": "building_contains_sensor",
          "sourceInstanceId": "BLDG-ONE",
          "targetInstanceId": "SN-TEMP-101"
        },
        {
          "id": "LI-2",
          "typeId": "building_contains_sensor",
          "sourceInstanceId": "BLDG-ONE",
          "targetInstanceId": "SN-CO2-402"
        },
        {
          "id": "LI-3",
          "typeId": "building_contains_sensor",
          "sourceInstanceId": "BLDG-METRO",
          "targetInstanceId": "SN-TEMP-202"
        },
        {
          "id": "LI-4",
          "typeId": "sensor_triggers_ticket",
          "sourceInstanceId": "SN-TEMP-101",
          "targetInstanceId": "TCKT-909"
        }
      ]
    }
  },
  {
    "id": "supply-chain-carbon",
    "name": "Supply Chain Carbon Telemetry",
    "description": "Logistics and supplier carbon footprint tracking ontology. Monitors supplier tier ratings, transit route efficiencies, and carbon offset ledgers.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "supplier",
          "label": "Supplier Node",
          "description": "An upstream vendor supplying raw materials or components.",
          "icon": "Factory",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Unique supplier code"
            },
            {
              "name": "name",
              "type": "string",
              "required": true,
              "description": "Supplier company name"
            },
            {
              "name": "esgRating",
              "type": "string",
              "required": true,
              "description": "ESG Compliance tier: A_PLUS, A, B, C"
            },
            {
              "name": "annualEmissionTons",
              "type": "number",
              "required": true,
              "description": "Reported annual CO2 equivalent in metric tons"
            }
          ]
        },
        {
          "id": "shipment_route",
          "label": "Transit Route",
          "description": "A logistics transport leg shipping goods between a supplier and warehouse.",
          "icon": "Truck",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Route transit tracking code"
            },
            {
              "name": "mode",
              "type": "string",
              "required": true,
              "description": "Transport mode: OCEAN, AIR, RAIL, ROAD"
            },
            {
              "name": "distanceKm",
              "type": "number",
              "required": true,
              "description": "Distance in kilometers"
            },
            {
              "name": "efficiencyIndex",
              "type": "number",
              "required": true,
              "description": "CO2 efficiency score per ton-km (0-100)"
            }
          ]
        },
        {
          "id": "carbon_ledger",
          "label": "Carbon Offset Ledger",
          "description": "Offset ledger logging carbon credit transactions and mitigations.",
          "icon": "Leaf",
          "primaryKey": "id",
          "properties": [
            {
              "name": "id",
              "type": "string",
              "required": true,
              "description": "Ledger ledger reference ID"
            },
            {
              "name": "creditsPurchased",
              "type": "number",
              "required": true,
              "description": "Carbon offsets in tons"
            },
            {
              "name": "certifiedAgency",
              "type": "string",
              "required": true,
              "description": "Offset certifier agency name"
            },
            {
              "name": "status",
              "type": "string",
              "required": true,
              "description": "Ledger state: PENDING, CERTIFIED, RETIRED"
            }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "supplier_utilizes_route",
          "label": "utilizes route",
          "sourceTypeId": "supplier",
          "targetTypeId": "shipment_route",
          "cardinality": "one-to-many",
          "description": "Indicates shipment routes used by the supplier."
        },
        {
          "id": "route_logged_in_ledger",
          "label": "logged in ledger",
          "sourceTypeId": "shipment_route",
          "targetTypeId": "carbon_ledger",
          "cardinality": "one-to-one",
          "description": "Maps transit route emissions offset credits records."
        }
      ],
      "actionTypes": [
        {
          "id": "purchase_offsets",
          "label": "Purchase Carbon Offsets",
          "description": "Initiates carbon offset acquisitions to mitigate high supplier emissions.",
          "affectedObjectTypeId": "carbon_ledger",
          "parameters": [
            {
              "name": "amountTons",
              "type": "number",
              "required": true,
              "description": "Offset amount in metric tons"
            }
          ],
          "logic": "Increase carbon_ledger.creditsPurchased, set status = \"CERTIFIED\""
        },
        {
          "id": "flag_high_emitter",
          "label": "Flag High ESG Risk",
          "description": "Flags a supplier whose annual emissions exceed the target ESG threshold.",
          "affectedObjectTypeId": "supplier",
          "parameters": [],
          "logic": "Set supplier.esgRating = \"C\", trigger sustainability alert"
        }
      ]
    },
    "universe": {
      "objects": [
        {
          "id": "SUPPLIER-ASIAN-STEEL",
          "typeId": "supplier",
          "properties": {
            "id": "SUPPLIER-ASIAN-STEEL",
            "name": "Pan-Asian Steel Corp",
            "esgRating": "B",
            "annualEmissionTons": 42000
          }
        },
        {
          "id": "SUPPLIER-GREEN-PKG",
          "typeId": "supplier",
          "properties": {
            "id": "SUPPLIER-GREEN-PKG",
            "name": "EcoPack Packaging Ltd",
            "esgRating": "A_PLUS",
            "annualEmissionTons": 1200
          }
        },
        {
          "id": "ROUTE-SEA-09",
          "typeId": "shipment_route",
          "properties": {
            "id": "ROUTE-SEA-09",
            "mode": "OCEAN",
            "distanceKm": 11200,
            "efficiencyIndex": 84
          }
        },
        {
          "id": "ROUTE-AIR-22",
          "typeId": "shipment_route",
          "properties": {
            "id": "ROUTE-AIR-22",
            "mode": "AIR",
            "distanceKm": 4800,
            "efficiencyIndex": 12
          }
        },
        {
          "id": "LEDGER-CREDIT-77",
          "typeId": "carbon_ledger",
          "properties": {
            "id": "LEDGER-CREDIT-77",
            "creditsPurchased": 15000,
            "certifiedAgency": "Gold Standard Agency",
            "status": "RETIRED"
          }
        }
      ],
      "links": [
        {
          "id": "LSC-1",
          "typeId": "supplier_utilizes_route",
          "sourceInstanceId": "SUPPLIER-ASIAN-STEEL",
          "targetInstanceId": "ROUTE-SEA-09"
        },
        {
          "id": "LSC-2",
          "typeId": "supplier_utilizes_route",
          "sourceInstanceId": "SUPPLIER-GREEN-PKG",
          "targetInstanceId": "ROUTE-AIR-22"
        },
        {
          "id": "LSC-3",
          "typeId": "route_logged_in_ledger",
          "sourceInstanceId": "ROUTE-SEA-09",
          "targetInstanceId": "LEDGER-CREDIT-77"
        }
      ]
    }
  },
  {
    "id": "blocket-marketplace",
    "name": "Blocket Marketplace",
    "description": "Swedish Blocket classifieds ontology representing vehicle categories, motorcycle listings, and the geographic hierarchies populated via Gemini.",
    "category": "Enterprise",
    "ontology": {
      "objectTypes": [
        {
          "id": "marketplace",
          "label": "Marketplace",
          "description": "Top-level classifieds marketplace platform.",
          "icon": "Globe",
          "primaryKey": "id",
          "properties": [
            { "name": "id", "type": "string", "required": true, "description": "Platform identifier" },
            { "name": "name", "type": "string", "required": true, "description": "Marketplace name" },
            { "name": "url", "type": "string", "required": false, "description": "Base URL" }
          ]
        },
        {
          "id": "listing_category",
          "label": "Listing Category",
          "description": "A classifieds marketplace category (e.g., Vehicles, Motorcyklar).",
          "icon": "Folder",
          "primaryKey": "id",
          "properties": [
            { "name": "id", "type": "string", "required": true, "description": "Category identifier" },
            { "name": "name", "type": "string", "required": true, "description": "Category name" },
            { "name": "categoryCode", "type": "string", "required": false, "description": "Slug/code" }
          ]
        },
        {
          "id": "motorcycle",
          "label": "Motorcycle Listing",
          "description": "Instantiated Blocket motorcycle listing schema.",
          "icon": "Shield",
          "primaryKey": "id",
          "properties": [
            { "name": "id", "type": "string", "required": true, "description": "Unique listing identifier" },
            { "name": "brand", "type": "string", "required": true, "description": "Vehicle brand/make" },
            { "name": "model", "type": "string", "required": true, "description": "Vehicle model name" },
            { "name": "price_sek", "type": "number", "required": true, "description": "Listing price in SEK" },
            { "name": "mileage_km", "type": "number", "required": true, "description": "Odometer reading in km" },
            { "name": "model_year", "type": "number", "required": true, "description": "Year of manufacture" },
            { "name": "location", "type": "string", "required": true, "description": "Resolved municipality location" },
            { "name": "kommun", "type": "string", "required": true, "description": "Sweden kommun" },
            { "name": "region", "type": "string", "required": true, "description": "Sweden region/län" },
            { "name": "country", "type": "string", "required": true, "description": "Country name" },
            { "name": "status", "type": "string", "required": true, "description": "Lifecycle status: active/removed" },
            { "name": "published_at", "type": "date", "required": false, "description": "Publish date" }
          ]
        },
        {
          "id": "sweden_geography",
          "label": "Sweden Geography",
          "description": "Geographical hierarchy nodes to drill down locations.",
          "icon": "MapPin",
          "primaryKey": "location",
          "properties": [
            { "name": "location", "type": "string", "required": true, "description": "Locality/town name" },
            { "name": "kommun", "type": "string", "required": true, "description": "Sweden Municipality" },
            { "name": "region", "type": "string", "required": true, "description": "Sweden Län/Region" },
            { "name": "country", "type": "string", "required": true, "description": "Country" }
          ]
        }
      ],
      "linkTypes": [
        {
          "id": "marketplace_has_category",
          "label": "has_category",
          "sourceTypeId": "marketplace",
          "targetTypeId": "listing_category",
          "cardinality": "one-to-many",
          "description": "Marketplace divides listings into categories"
        },
        {
          "id": "category_has_listings",
          "label": "has_listings",
          "sourceTypeId": "listing_category",
          "targetTypeId": "motorcycle",
          "cardinality": "one-to-many",
          "description": "Category groups specific listings"
        },
        {
          "id": "motorcycle_located_in_geography",
          "label": "located_in",
          "sourceTypeId": "motorcycle",
          "targetTypeId": "sweden_geography",
          "cardinality": "many-to-one",
          "description": "Listings are mapped to geographical nodes"
        }
      ],
      "actionTypes": []
    },
    "universe": {
      "objects": [
        {
          "id": "marketplace-blocket",
          "typeId": "marketplace",
          "properties": {
            "id": "marketplace-blocket",
            "name": "Blocket",
            "url": "https://www.blocket.se"
          }
        },
        {
          "id": "category-fordon",
          "typeId": "listing_category",
          "properties": {
            "id": "category-fordon",
            "name": "Fordon",
            "categoryCode": "vehicles"
          }
        },
        {
          "id": "category-mc",
          "typeId": "listing_category",
          "properties": {
            "id": "category-mc",
            "name": "Motorcyklar",
            "categoryCode": "motorcycles"
          }
        },
        {
          "id": "mc-yamaha-mt07",
          "typeId": "motorcycle",
          "properties": {
            "id": "mc-yamaha-mt07",
            "brand": "Yamaha",
            "model": "MT-07",
            "price_sek": 75000,
            "mileage_km": 12000,
            "model_year": 2021,
            "location": "Göteborg",
            "kommun": "Göteborg",
            "region": "Västra Götaland",
            "country": "Sweden",
            "status": "active",
            "published_at": "2026-06-01"
          }
        },
        {
          "id": "mc-honda-cb650r",
          "typeId": "motorcycle",
          "properties": {
            "id": "mc-honda-cb650r",
            "brand": "Honda",
            "model": "CB650R",
            "price_sek": 82000,
            "mileage_km": 4500,
            "model_year": 2022,
            "location": "Bromma",
            "kommun": "Stockholm",
            "region": "Stockholm",
            "country": "Sweden",
            "status": "active",
            "published_at": "2026-06-03"
          }
        },
        {
          "id": "geo-goteborg",
          "typeId": "sweden_geography",
          "properties": {
            "location": "Göteborg",
            "kommun": "Göteborg",
            "region": "Västra Götaland",
            "country": "Sweden"
          }
        },
        {
          "id": "geo-bromma",
          "typeId": "sweden_geography",
          "properties": {
            "location": "Bromma",
            "kommun": "Stockholm",
            "region": "Stockholm",
            "country": "Sweden"
          }
        }
      ],
      "links": [
        {
          "id": "L-MP-1",
          "typeId": "marketplace_has_category",
          "sourceInstanceId": "marketplace-blocket",
          "targetInstanceId": "category-fordon"
        },
        {
          "id": "L-MP-2",
          "typeId": "marketplace_has_category",
          "sourceInstanceId": "marketplace-blocket",
          "targetInstanceId": "category-mc"
        },
        {
          "id": "L-CAT-1",
          "typeId": "category_has_listings",
          "sourceInstanceId": "category-mc",
          "targetInstanceId": "mc-yamaha-mt07"
        },
        {
          "id": "L-CAT-2",
          "typeId": "category_has_listings",
          "sourceInstanceId": "category-mc",
          "targetInstanceId": "mc-honda-cb650r"
        },
        {
          "id": "L-GEO-1",
          "typeId": "motorcycle_located_in_geography",
          "sourceInstanceId": "mc-yamaha-mt07",
          "targetInstanceId": "geo-goteborg"
        },
        {
          "id": "L-GEO-2",
          "typeId": "motorcycle_located_in_geography",
          "sourceInstanceId": "mc-honda-cb650r",
          "targetInstanceId": "geo-bromma"
        }
      ]
    }
  }
];

export const COMMON_PROPERTIES = {
  id: { name: 'id', type: 'string', required: true, description: 'Unique primary identifier' },
  name: { name: 'name', type: 'string', required: true, description: 'Descriptive display name' },
  status: { name: 'status', type: 'string', required: false, description: 'Lifecycle status state' },
  created_at: { name: 'created_at', type: 'date', required: false, description: 'Timestamp of registration' }
} as const;
