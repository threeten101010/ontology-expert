export type PropertyDataType = 'string' | 'number' | 'boolean' | 'date';

export interface PropertyType {
  name: string;
  type: PropertyDataType;
  required: boolean;
  description: string;
}

export interface ObjectType {
  id: string; // e.g., 'asset', 'order'
  label: string; // e.g., 'Asset', 'Order'
  description: string;
  icon: string; // Lucide icon name, e.g., 'Plane', 'User', 'ShoppingCart'
  primaryKey: string; // e.g., 'id'
  properties: PropertyType[];
}

export type Cardinality = 'one-to-one' | 'one-to-many' | 'many-to-one' | 'many-to-many';

export interface LinkType {
  id: string; // e.g., 'asset_tracks_target'
  label: string; // e.g., 'tracks'
  sourceTypeId: string; // ObjectType id
  targetTypeId: string; // ObjectType id
  cardinality: Cardinality;
  description: string;
}

export interface ActionParameter {
  name: string;
  type: 'string' | 'number' | 'boolean';
  required: boolean;
  description: string;
}

export interface ActionType {
  id: string; // e.g., 'dispatch_asset'
  label: string; // e.g., 'Dispatch Asset'
  description: string;
  affectedObjectTypeId: string; // ObjectType id
  parameters: ActionParameter[];
  logic: string; // Descriptive logic (e.g., 'Updates asset status to ACTIVE and assigns patrol path')
}

export interface Ontology {
  objectTypes: ObjectType[];
  linkTypes: LinkType[];
  actionTypes: ActionType[];
}

// Instance Data (The "Semantic Universe")
export interface ObjectInstance {
  id: string; // Unique primary key value
  typeId: string; // ObjectType id
  properties: Record<string, any>;
}

export interface LinkInstance {
  id: string;
  typeId: string; // LinkType id
  sourceInstanceId: string; // ObjectInstance id of source
  targetInstanceId: string; // ObjectInstance id of target
}

export interface SemanticUniverse {
  objects: ObjectInstance[];
  links: LinkInstance[];
}

// Query Engine types
export interface QueryCondition {
  property: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'in';
  value: any;
}

export interface SemanticQuery {
  objectTypeId: string;
  conditions: QueryCondition[];
  linkedTo?: {
    linkTypeId: string;
    targetObjectTypeId: string;
    conditions: QueryCondition[];
  };
}

export interface QueryResult {
  matchingObjects: ObjectInstance[];
  matchingLinks: LinkInstance[];
  connectedObjects: ObjectInstance[];
  timeTakenMs: number;
}
