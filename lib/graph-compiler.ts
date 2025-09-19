import { Graph, CompiledGraph, Node, NodeType } from '@/types/graph';

export class GraphCompiler {
  private static readonly NODE_WEIGHTS: Record<NodeType, number> = {
    'InitialImage': 1.0,
    'ProductImage': 0.8,
    'Background': 0.9,
    'Style': 1.0,
    'Camera': 0.7,
  };

  private static readonly PROMPT_SECTIONS: Record<NodeType, string> = {
    'InitialImage': 'Main subject: ',
    'ProductImage': 'Product integration: ',
    'Background': 'Background setting: ',
    'Style': 'Photography style: ',
    'Camera': 'Camera settings: ',
  };

  /**
   * Compiles a graph into a mega prompt and collects all images
   */
  static compile(graph: Graph): CompiledGraph {
    this.validateGraph(graph);
    
    const sortedNodes = this.sortNodesByExecutionOrder(graph);
    const megaPrompt = this.buildMegaPrompt(sortedNodes);
    const images = this.collectImages(sortedNodes);
    const nodeOrder = sortedNodes.map(node => node.id);

    return {
      megaPrompt,
      images,
      nodeOrder,
    };
  }

  /**
   * Validates the graph structure
   */
  private static validateGraph(graph: Graph): void {
    if (!graph.nodes || graph.nodes.length === 0) {
      throw new Error('Graph must contain at least one node');
    }

    // Check for required node types
    const nodeTypes = graph.nodes.map(n => n.type);
    if (!nodeTypes.includes('InitialImage')) {
      throw new Error('Graph must contain an InitialImage node');
    }

    // Validate edges reference existing nodes
    const nodeIds = new Set(graph.nodes.map(n => n.id));
    for (const edge of graph.edges) {
      if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
        throw new Error(`Edge references non-existent node: ${edge.from} -> ${edge.to}`);
      }
    }
  }

  /**
   * Sorts nodes by execution order (topological sort based on edges)
   */
  private static sortNodesByExecutionOrder(graph: Graph): Node[] {
    const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));
    const inDegree = new Map<string, number>();
    const adjacencyList = new Map<string, string[]>();

    // Initialize
    for (const node of graph.nodes) {
      inDegree.set(node.id, 0);
      adjacencyList.set(node.id, []);
    }

    // Build adjacency list and calculate in-degrees
    for (const edge of graph.edges) {
      const currentInDegree = inDegree.get(edge.to) || 0;
      inDegree.set(edge.to, currentInDegree + 1);
      
      const neighbors = adjacencyList.get(edge.from) || [];
      neighbors.push(edge.to);
      adjacencyList.set(edge.from, neighbors);
    }

    // Topological sort
    const queue: string[] = [];
    const result: Node[] = [];

    // Start with nodes that have no incoming edges
    for (const [nodeId, degree] of inDegree) {
      if (degree === 0) {
        queue.push(nodeId);
      }
    }

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const node = nodeMap.get(currentId);
      if (node) {
        result.push(node);
      }

      const neighbors = adjacencyList.get(currentId) || [];
      for (const neighbor of neighbors) {
        const newInDegree = (inDegree.get(neighbor) || 0) - 1;
        inDegree.set(neighbor, newInDegree);
        
        if (newInDegree === 0) {
          queue.push(neighbor);
        }
      }
    }

    // If we couldn't process all nodes, there's a cycle
    if (result.length !== graph.nodes.length) {
      throw new Error('Graph contains cycles');
    }

    return result;
  }

  /**
   * Builds the mega prompt from sorted nodes
   */
  private static buildMegaPrompt(nodes: Node[]): string {
    const promptParts: string[] = [];
    
    for (const node of nodes) {
      if (node.params.prompt) {
        const section = this.PROMPT_SECTIONS[node.type];
        const weight = node.params.weight || this.NODE_WEIGHTS[node.type];
        
        // Add weight-based emphasis
        const emphasis = weight >= 0.9 ? ' (high priority)' : 
                        weight >= 0.7 ? ' (medium priority)' : 
                        ' (low priority)';
        
        promptParts.push(`${section}${node.params.prompt}${emphasis}`);
      }
    }

    const basePrompt = promptParts.join('. ');
    
    return `Create a professional photo booth image where: ${basePrompt}. Ensure all elements blend naturally and the composition is visually appealing. The final image should be high-quality, realistic, and professionally composed.`;
  }

  /**
   * Collects all images from nodes
   */
  private static collectImages(nodes: Node[]): CompiledGraph['images'] {
    const images: CompiledGraph['images'] = {};

    for (const node of nodes) {
      if (node.params.image) {
        switch (node.type) {
          case 'InitialImage':
            images.initial = node.params.image;
            break;
          case 'ProductImage':
            images.product = node.params.image;
            break;
          case 'Background':
            images.background = node.params.image;
            break;
        }
      }
    }

    return images;
  }

  /**
   * Creates a default graph for testing
   */
  static createDefaultGraph(): Graph {
    return {
      nodes: [
        {
          id: 'n1',
          type: 'InitialImage',
          params: {
            prompt: 'A person posing for a photo',
            weight: 1.0,
          },
        },
        {
          id: 'n2',
          type: 'ProductImage',
          params: {
            prompt: 'Product should be naturally integrated into the scene',
            weight: 0.8,
            placement: 'hand',
          },
        },
        {
          id: 'n3',
          type: 'Background',
          params: {
            prompt: 'Professional studio background with soft lighting',
            weight: 0.9,
            blendMode: 'seamless',
          },
        },
        {
          id: 'n4',
          type: 'Style',
          params: {
            prompt: 'Super realistic, 4K, professional photography, cinematic lighting',
            weight: 1.0,
          },
        },
        {
          id: 'n5',
          type: 'Camera',
          params: {
            prompt: '50mm lens, cinematic angle, shallow depth of field',
            weight: 0.7,
          },
        },
      ],
      edges: [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
        { from: 'n3', to: 'n4' },
        { from: 'n4', to: 'n5' },
      ],
      metadata: {
        version: '1.0',
        created: new Date().toISOString(),
      },
    };
  }
}

