import React, { useState } from 'react';
import * as Icons from 'lucide-react';
import type { Ontology, ObjectType, LinkType, ActionType } from '../types/ontology';

interface AiAssistantProps {
  ontology: Ontology;
  onUpdateOntology: (ontology: Ontology) => void;
  onAddAuditLog: (log: string) => void;
}

interface Proposal {
  explanation: string;
  objectTypes: ObjectType[];
  linkTypes: LinkType[];
  actionTypes: ActionType[];
}

export const AiAssistant: React.FC<AiAssistantProps> = ({
  ontology,
  onUpdateOntology,
  onAddAuditLog,
}) => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; proposal?: Proposal }>>([
    {
      sender: 'ai',
      text: 'Greetings. I am your AI Ontology Architect, specialized in semantic structures inspired by Palantir Foundry and Anduril Lattice. Describe your operational domain or scenario below, and I will generate a custom data model with robust entity definitions, link structures, and transactional write-back Actions.',
    },
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingSteps, setThinkingSteps] = useState<string[]>([]);
  const [currentProposal, setCurrentProposal] = useState<Proposal | null>(null);

  // Pre-configured situation proposals
  const SITUATIONS = [
    {
      label: 'Ride-Sharing Platform',
      prompt: 'Design an ontology for a ride-sharing service like Uber with real-time driver tracking and billing.',
    },
    {
      label: 'Clinical Patient Flow',
      prompt: 'Model a patient hospital lifecycle including admissions, consultations, and prescriptions.',
    },
    {
      label: 'Autonomous Cargo Fleet',
      prompt: 'Build an ontology for autonomous cargo ships and delivery drones routing containers to seaport hubs.',
    },
    {
      label: 'Smart Agro IoT',
      prompt: 'Configure a smart farming sensor network linking crop fields, soil sensors, and irrigation systems.',
    },
  ];

  const PROPOSALS_DB: Record<string, Proposal> = {
    ride_sharing: {
      explanation: 'This ontology establishes standard nodes for spatial assets (vehicles, drivers) and transactional items (trips, payments). It binds driver logs to specific physical vehicles and models the ride-request loop through explicit link relationships and write-back Actions.',
      objectTypes: [
        {
          id: 'driver',
          label: 'Rider Driver',
          description: 'A licensed motorist registered on the platform.',
          icon: 'User',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'Unique driver license/id' },
            { name: 'callsign', type: 'string', required: true, description: 'Driver operating name' },
            { name: 'status', type: 'string', required: true, description: 'Availability state: ON_TRIP, AVAILABLE, OFFLINE' },
            { name: 'rating', type: 'number', required: false, description: 'Customer feedback score (1-5)' },
          ],
        },
        {
          id: 'vehicle',
          label: 'Operational Vehicle',
          description: 'A physical car or bike registered for trips.',
          icon: 'Plane',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'License plate number' },
            { name: 'model', type: 'string', required: true, description: 'Car make and model' },
            { name: 'batteryLevel', type: 'number', required: true, description: 'Fuel/Charge percentage remaining' },
            { name: 'status', type: 'string', required: true, description: 'Condition status: ACTIVE, SERVICE' },
          ],
        },
        {
          id: 'trip',
          label: 'Customer Trip',
          description: 'A ride booking transaction recording start and destination points.',
          icon: 'MapPin',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'System-generated trip reference' },
            { name: 'pickupLocation', type: 'string', required: true, description: 'Pickup coordinates or address' },
            { name: 'dropoffLocation', type: 'string', required: true, description: 'Destination address' },
            { name: 'fareUSD', type: 'number', required: true, description: 'Price in US Dollars' },
            { name: 'status', type: 'string', required: true, description: 'State: REQUESTED, ASSIGNED, COMPLETED' },
          ],
        },
      ],
      linkTypes: [
        {
          id: 'driver_drives_vehicle',
          label: 'drives',
          sourceTypeId: 'driver',
          targetTypeId: 'vehicle',
          cardinality: 'one-to-one',
          description: 'Active vehicle pairing for the shift.',
        },
        {
          id: 'driver_assigned_trip',
          label: 'serves trip',
          sourceTypeId: 'driver',
          targetTypeId: 'trip',
          cardinality: 'one-to-many',
          description: 'Active dispatch link between driver and booking.',
        },
      ],
      actionTypes: [
        {
          id: 'dispatch_driver',
          label: 'Dispatch Driver to Trip',
          description: 'Allocates an available driver to a newly requested trip record.',
          affectedObjectTypeId: 'trip',
          parameters: [
            { name: 'driverId', type: 'string', required: true, description: 'The license plate/ID of driver' },
          ],
          logic: 'Set trip.status = "ASSIGNED", link driver to trip, set driver.status = "ON_TRIP"',
        },
        {
          id: 'complete_trip',
          label: 'Complete Trip Log',
          description: 'Signals coordinates reached and triggers fare capture.',
          affectedObjectTypeId: 'trip',
          parameters: [],
          logic: 'Set trip.status = "COMPLETED", set driver.status = "AVAILABLE"',
        },
      ],
    },
    clinical_flow: {
      explanation: 'A clinical ontology tracking medical workflows. Captures patients, physicians, and records, structuring the consultation lifecycle and enabling analytical audits of pharmacy prescriptions.',
      objectTypes: [
        {
          id: 'patient',
          label: 'Clinical Patient',
          description: 'An individual admitted for consultation or hospital treatment.',
          icon: 'User',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'Medical record number (MRN)' },
            { name: 'name', type: 'string', required: true, description: 'Patient legal name' },
            { name: 'insuranceTier', type: 'string', required: true, description: 'Coverage: PREMIUM, STANDARD, NONE' },
            { name: 'status', type: 'string', required: true, description: 'Admissions: ADMITTED, DISCHARGED' },
          ],
        },
        {
          id: 'physician',
          label: 'Staff Physician',
          description: 'An active clinical practitioner/doctor.',
          icon: 'Shield',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'National Provider Identifier (NPI)' },
            { name: 'name', type: 'string', required: true, description: 'Physician name' },
            { name: 'specialty', type: 'string', required: true, description: 'Medical department' },
            { name: 'status', type: 'string', required: true, description: 'Availability: ON_CALL, OFF_DUTY' },
          ],
        },
        {
          id: 'consultation',
          label: 'Clinical Consultation',
          description: 'An active examination meeting mapping patient symptoms.',
          icon: 'Activity',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'Consultation serial code' },
            { name: 'symptoms', type: 'string', required: true, description: 'Patient symptoms reported' },
            { name: 'diagnosis', type: 'string', required: false, description: 'Determined medical classification' },
            { name: 'status', type: 'string', required: true, description: 'State: IN_PROGRESS, COMPLETED' },
          ],
        },
      ],
      linkTypes: [
        {
          id: 'physician_conducts_consult',
          label: 'conducts',
          sourceTypeId: 'physician',
          targetTypeId: 'consultation',
          cardinality: 'one-to-many',
          description: 'Doctor managing the specific clinical meeting.',
        },
        {
          id: 'patient_receives_consult',
          label: 'examines patient',
          sourceTypeId: 'consultation',
          targetTypeId: 'patient',
          cardinality: 'many-to-one',
          description: 'Associates the exam session to the subject patient.',
        },
      ],
      actionTypes: [
        {
          id: 'diagnose_condition',
          label: 'Log Medical Diagnosis',
          description: 'Registers the clinical diagnosis code on a completed consultation.',
          affectedObjectTypeId: 'consultation',
          parameters: [
            { name: 'diagnosisCode', type: 'string', required: true, description: 'ICD-10 clinical code' },
          ],
          logic: 'Set consultation.diagnosis = diagnosisCode, set consultation.status = "COMPLETED"',
        },
      ],
    },
    cargo_fleet: {
      explanation: 'Inspired by tactical distribution models, this cargo fleet ontology links transport vessels (drones, ships) to freight containers and central seaports. Designed to track fuel/charge levels, carrying capabilities, and logistics routing.',
      objectTypes: [
        {
          id: 'vessel',
          label: 'Transport Vessel',
          description: 'An autonomous shipping ship or heavy-lift drone carrying cargo.',
          icon: 'Plane',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'Transponder IMO/Identifier' },
            { name: 'class', type: 'string', required: true, description: 'Vehicle class: CONTAINER_SHIP, CARGO_DRONE' },
            { name: 'fuelCapacity', type: 'number', required: true, description: 'Current power/fuel level (%)' },
            { name: 'status', type: 'string', required: true, description: 'Transit: MOORED, IN_TRANSIT, EMERGENCY' },
          ],
        },
        {
          id: 'container',
          label: 'Freight Container',
          description: 'A physical shipping container holding commercial commodities.',
          icon: 'Package',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'ISO 6346 shipping code' },
            { name: 'weightTons', type: 'number', required: true, description: 'Gross weight in metric tons' },
            { name: 'hazardClass', type: 'string', required: false, description: 'Hazmat class identifier' },
          ],
        },
        {
          id: 'seaport',
          label: 'Logistics Seaport',
          description: 'A central terrestrial logistics terminal hub.',
          icon: 'Home',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'UN/LOCODE port abbreviation' },
            { name: 'location', type: 'string', required: true, description: 'Country and harbor name' },
            { name: 'dockCapacity', type: 'number', required: true, description: 'Maximum vessel berthing slots' },
          ],
        },
      ],
      linkTypes: [
        {
          id: 'vessel_carries_container',
          label: 'carries container',
          sourceTypeId: 'vessel',
          targetTypeId: 'container',
          cardinality: 'one-to-many',
          description: 'Active freight loaded onto the shipping vessel.',
        },
        {
          id: 'vessel_routes_to_port',
          label: 'routes to port',
          sourceTypeId: 'vessel',
          targetTypeId: 'seaport',
          cardinality: 'many-to-one',
          description: 'Destination transponder routing for delivery.',
        },
      ],
      actionTypes: [
        {
          id: 'vessel_berth',
          label: 'Signal Port Berthing',
          description: 'Locks vessel coordinates to a mooring dock slot and updates status.',
          affectedObjectTypeId: 'vessel',
          parameters: [
            { name: 'portId', type: 'string', required: true, description: 'The UN/LOCODE port ID' },
          ],
          logic: 'Set vessel.status = "MOORED", link vessel to portId, trigger cargo offload manifest',
        },
      ],
    },
    smart_agro: {
      explanation: 'IoT framework tracking real-time smart agriculture sensors. Relates geographical crop fields to soil telemetry microcontrollers and remote water valve triggers.',
      objectTypes: [
        {
          id: 'crop_field',
          label: 'Agricultural Crop Field',
          description: 'A designated farming sector growing specific cash crops.',
          icon: 'Building',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'Field sector abbreviation' },
            { name: 'cropType', type: 'string', required: true, description: 'Cultivated crop: SOYBEAN, CORN, WHEAT' },
            { name: 'acreage', type: 'number', required: true, description: 'Surface area in acres' },
            { name: 'soilHealthScore', type: 'number', required: true, description: 'Aggregated nitrogen/health index' },
          ],
        },
        {
          id: 'soil_sensor',
          label: 'Soil Sensor Node',
          description: 'A physical hardware telemetry node measuring ground properties.',
          icon: 'Radio',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'Hardware MAC Address' },
            { name: 'moisturePercent', type: 'number', required: true, description: 'Volumetric soil water content (%)' },
            { name: 'temperatureC', type: 'number', required: true, description: 'Soil temperature in Celsius' },
            { name: 'status', type: 'string', required: true, description: 'Device: ACTIVE, CALIBRATING, LOW_BATTERY' },
          ],
        },
        {
          id: 'irrigation_valve',
          label: 'Irrigation Valve Actuator',
          description: 'A remote solenoidal valve regulating water sprinklers.',
          icon: 'Wrench',
          primaryKey: 'id',
          properties: [
            { name: 'id', type: 'string', required: true, description: 'Actuator terminal code' },
            { name: 'flowRateLPM', type: 'number', required: true, description: 'Water flow rate (liters/min)' },
            { name: 'status', type: 'string', required: true, description: 'Valve state: SHUT, OPEN' },
          ],
        },
      ],
      linkTypes: [
        {
          id: 'sensor_deployed_field',
          label: 'deployed in field',
          sourceTypeId: 'soil_sensor',
          targetTypeId: 'crop_field',
          cardinality: 'many-to-one',
          description: 'The physical sector monitored by this telemetry node.',
        },
        {
          id: 'valve_waters_field',
          label: 'waters field',
          sourceTypeId: 'irrigation_valve',
          targetTypeId: 'crop_field',
          cardinality: 'one-to-many',
          description: 'Identifies which fields are irrigated by this solenoid valve.',
        },
      ],
      actionTypes: [
        {
          id: 'trigger_watering',
          label: 'Actuate Watering Cycle',
          description: 'Dispatches OTA relay signals to actuate solenoids and flow water.',
          affectedObjectTypeId: 'irrigation_valve',
          parameters: [
            { name: 'durationMins', type: 'number', required: true, description: 'Irrigation cycle run-time' },
          ],
          logic: 'Set irrigation_valve.status = "OPEN", schedule automatic shutoff event',
        },
      ],
    },
  };

  const handleSituationClick = (promptText: string) => {
    setQuery(promptText);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const userText = query;
    setMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setQuery('');
    setIsThinking(true);
    setCurrentProposal(null);

    // Identify which pre-made proposal is a best match, else provide fallback
    let matchKey = 'ride_sharing';
    const textLower = userText.toLowerCase();
    if (textLower.includes('patient') || textLower.includes('clinical') || textLower.includes('health') || textLower.includes('hospital')) {
      matchKey = 'clinical_flow';
    } else if (textLower.includes('cargo') || textLower.includes('ship') || textLower.includes('drone') || textLower.includes('fleet') || textLower.includes('vessel')) {
      matchKey = 'cargo_fleet';
    } else if (textLower.includes('agro') || textLower.includes('farm') || textLower.includes('sensor') || textLower.includes('crop') || textLower.includes('irrigation')) {
      matchKey = 'smart_agro';
    }

    const proposal = PROPOSALS_DB[matchKey];

    // Simulate thinking process steps
    const steps = [
      '1. Initializing Semantic Parser Loop over situation requirements...',
      '2. Querying knowledge schemas & identifying core real-world entity types...',
      '3. Applying Palantir-Foundry object standards and Anduril Lattice telemetry interfaces...',
      '4. Building relation mappings & resolving cardinalities...',
      '5. Structuring Transactional Action parameter write-back loops...',
      '6. Compiling architectural specifications and schema proposal...',
    ];

    setThinkingSteps([]);

    for (let i = 0; i < steps.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setThinkingSteps((prev) => [...prev, steps[i]]);
    }

    setIsThinking(false);
    setMessages((prev) => [
      ...prev,
      {
        sender: 'ai',
        text: `Based on your request, I have engineered an ontology blueprint. Below is a structured analysis of the entity schema, links, and operational actions optimal for this context. You can directly incorporate this structure into your active workspace.`,
        proposal: proposal,
      },
    ]);
    setCurrentProposal(proposal);
  };

  const applyProposalToSchema = () => {
    if (!currentProposal) return;

    // Filter out duplicates
    const existingObjIds = ontology.objectTypes.map((o) => o.id);
    const existingLinkIds = ontology.linkTypes.map((l) => l.id);
    const existingActIds = ontology.actionTypes.map((a) => a.id);

    const filteredObjs = currentProposal.objectTypes.filter((o) => !existingObjIds.includes(o.id));
    const filteredLinks = currentProposal.linkTypes.filter((l) => !existingLinkIds.includes(l.id));
    const filteredActs = currentProposal.actionTypes.filter((a) => !existingActIds.includes(a.id));

    const updatedOntology = {
      objectTypes: [...ontology.objectTypes, ...filteredObjs],
      linkTypes: [...ontology.linkTypes, ...filteredLinks],
      actionTypes: [...ontology.actionTypes, ...filteredActs],
    };

    onUpdateOntology(updatedOntology);
    onAddAuditLog(
      `AI_ARCHITECT: Successfully injected ${filteredObjs.length} Object Types, ${filteredLinks.length} Link Types, and ${filteredActs.length} Action Types into the active workspace.`
    );
    setCurrentProposal(null);
    alert('Proposed ontology has been successfully merged into your active workspace!');
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0f1d] text-slate-200">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-[#0f172a] border-b border-slate-800">
        <Icons.Bot className="w-5 h-5 text-blue-500 animate-bounce" />
        <h2 className="text-sm font-bold uppercase tracking-wider font-mono">
          AI Semantic Architect
        </h2>
      </div>

      {/* Messages view */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-xl p-3.5 border ${
                msg.sender === 'user'
                  ? 'bg-blue-600/10 border-blue-900/40 text-slate-200 font-sans'
                  : 'bg-slate-900/60 border-slate-800 text-slate-300 font-sans'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1.5 text-[10px] font-mono tracking-wider font-semibold text-slate-500 uppercase select-none">
                {msg.sender === 'user' ? (
                  <>
                    <Icons.User className="w-3 h-3 text-blue-400" />
                    <span>USER REQUEST</span>
                  </>
                ) : (
                  <>
                    <Icons.Bot className="w-3 h-3 text-blue-400" />
                    <span>AI ARCHITECT</span>
                  </>
                )}
              </div>
              <p className="text-xs leading-relaxed font-sans">{msg.text}</p>

              {/* Proposed Ontology Blueprints Panel */}
              {msg.proposal && (
                <div className="mt-4 border border-slate-800 bg-[#0a0f1d] rounded-xl overflow-hidden shadow-2xl">
                  <div className="bg-[#0f172a] px-3.5 py-2 border-b border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-widest">
                      PROPOSAL Blueprints
                    </span>
                    <Icons.Cpu className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="p-3.5 space-y-3">
                    <p className="text-[11px] text-slate-400 leading-normal font-sans">
                      {msg.proposal.explanation}
                    </p>

                    {/* Proposal Details Summary */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-slate-950 p-2 rounded-lg border border-slate-900">
                        <span className="text-[9px] font-mono text-slate-500 block uppercase font-bold">Objects</span>
                        <span className="text-xs font-mono font-bold text-slate-300">
                          {msg.proposal.objectTypes.map((o) => o.label).join(', ')}
                        </span>
                      </div>
                      <div className="bg-slate-950 p-2 rounded-lg border border-slate-900">
                        <span className="text-[9px] font-mono text-slate-500 block uppercase font-bold">Links</span>
                        <span className="text-xs font-mono font-bold text-slate-300">
                          {msg.proposal.linkTypes.map((l) => l.label).join(', ')}
                        </span>
                      </div>
                      <div className="bg-slate-950 p-2 rounded-lg border border-slate-900">
                        <span className="text-[9px] font-mono text-slate-500 block uppercase font-bold">Actions</span>
                        <span className="text-xs font-mono font-bold text-slate-300">
                          {msg.proposal.actionTypes.map((a) => a.label).join(', ')}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={applyProposalToSchema}
                      className="w-full mt-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-slate-950 font-bold py-2 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 font-mono shadow-lg shadow-blue-900/10"
                    >
                      <Icons.PlusCircle className="w-3.5 h-3.5 fill-current" />
                      Incorporate Into Active Schema
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Thinking Steps Display */}
        {isThinking && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-xl p-3.5 bg-slate-950 border border-slate-900 text-slate-400 font-mono text-[10px] space-y-1.5 shadow-2xl">
              <div className="flex items-center gap-2 mb-1">
                <Icons.Terminal className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
                <span className="text-[9px] tracking-widest font-bold uppercase text-blue-500">
                  Lattice Reasoning Engine Running...
                </span>
              </div>
              <div className="space-y-1">
                {thinkingSteps.map((step, idx) => (
                  <p key={idx} className="text-slate-300 leading-normal animate-pulse">
                    {step}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Scenarios Catalog */}
      {messages.length === 1 && !isThinking && (
        <div className="p-4 bg-slate-950/60 border-t border-slate-900 space-y-2">
          <span className="text-[9px] font-mono font-bold tracking-widest text-slate-500 uppercase block select-none">
            Domain Scenarios Presets
          </span>
          <div className="grid grid-cols-2 gap-2">
            {SITUATIONS.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSituationClick(s.prompt)}
                className="text-left bg-slate-900 hover:bg-slate-800 border border-slate-800/80 rounded-lg p-2 transition-all group"
              >
                <span className="text-[11px] font-bold text-slate-300 group-hover:text-blue-400 block font-mono">
                  {s.label}
                </span>
                <span className="text-[9px] text-slate-500 leading-tight block truncate mt-0.5 font-sans">
                  {s.prompt}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input controls */}
      <form onSubmit={handleSend} className="p-3 bg-[#0f172a] border-t border-slate-800 flex gap-2">
        <input
          type="text"
          className="flex-1 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-mono text-slate-200"
          placeholder="e.g. Model a ride sharing platform..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={isThinking}
        />
        <button
          type="submit"
          disabled={isThinking || !query.trim()}
          className="bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold p-2.5 rounded-xl transition-colors flex items-center justify-center"
        >
          <Icons.Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
