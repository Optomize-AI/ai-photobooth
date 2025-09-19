export type NodeType = 
  | 'InitialImage'
  | 'ProductImage' 
  | 'Background'
  | 'Style'
  | 'Camera';

export interface NodeParams {
  image?: string; // Base64 encoded image or file reference
  prompt?: string;
  weight?: number;
  placement?: string;
  blendMode?: string;
}

export interface Node {
  id: string;
  type: NodeType;
  params: NodeParams;
  position?: { x: number; y: number };
}

export interface Edge {
  from: string;
  to: string;
  weight?: number;
}

export interface Graph {
  nodes: Node[];
  edges: Edge[];
  metadata?: {
    version: string;
    created: string;
  };
}

export interface CompiledGraph {
  megaPrompt: string;
  images: {
    initial?: string;
    product?: string;
    background?: string;
  };
  nodeOrder: string[];
}

export interface GenerationRequest {
  graph: Graph;
  images: {
    initial?: File;
    product?: File;
    background?: File;
  };
}

export interface GenerationResponse {
  success: boolean;
  image?: string; // Base64 encoded result image
  error?: string;
  prompt?: string; // The compiled prompt that was used
}

