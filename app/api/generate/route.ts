import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { GraphCompiler } from '@/lib/graph-compiler';
import { Graph, GenerationResponse } from '@/types/graph';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    // Extract graph from form data
    const graphJson = formData.get('graph') as string;
    if (!graphJson) {
      return NextResponse.json(
        { success: false, error: 'Graph data is required' },
        { status: 400 }
      );
    }

    const graph: Graph = JSON.parse(graphJson);
    
    // Extract image files
    const initialImage = formData.get('initialImage') as File | null;
    const productImage = formData.get('productImage') as File | null;
    const backgroundImage = formData.get('backgroundImage') as File | null;

    // Compile the graph
    const compiledGraph = GraphCompiler.compile(graph);
    
    // Prepare images for Gemini API
    const contents: any[] = [
      { text: compiledGraph.megaPrompt }
    ];

    // Add images to contents (up to 3 images as per Gemini's limit)
    const imageFiles = [
      { file: initialImage, type: 'initial' },
      { file: productImage, type: 'product' },
      { file: backgroundImage, type: 'background' }
    ].filter(item => item.file);

    for (const { file } of imageFiles.slice(0, 3)) { // Limit to 3 images
      if (file) {
        const arrayBuffer = await file.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString('base64');
        
        contents.push({
          inlineData: {
            mimeType: file.type,
            data: base64,
          },
        });
      }
    }

    // Initialize Gemini client
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: 'Gemini API key not configured' },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenAI({ apiKey });
    
    // Generate image using Gemini with retry logic
    let response;
    let retryCount = 0;
    const maxRetries = 3;
    
    while (retryCount < maxRetries) {
      try {
        response = await genAI.models.generateContent({
          model: "gemini-2.5-flash-image-preview",
          contents: contents,
        });
        break; // Success, exit retry loop
      } catch (error: any) {
        if (error.status === 429 && retryCount < maxRetries - 1) {
          // Rate limited, wait and retry
          const waitTime = Math.pow(2, retryCount) * 1000; // Exponential backoff
          console.log(`Rate limited, waiting ${waitTime}ms before retry ${retryCount + 1}`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          retryCount++;
        } else {
          throw error; // Re-throw if not rate limit or max retries reached
        }
      }
    }

    // Extract the generated image
    console.log('Full response structure:', JSON.stringify(response, null, 2));
    
    const candidate = response.candidates?.[0];
    if (!candidate || !candidate.content?.parts) {
      console.log('No candidate or parts found');
      return NextResponse.json(
        { success: false, error: 'No image generated' },
        { status: 500 }
      );
    }

    console.log('Candidate parts:', candidate.content.parts);
    
    // Look for image data in parts
    const imagePart = candidate.content.parts.find(part => 
      part.inlineData || part.inline_data || part.imageData || part.image_data
    );
    
    if (!imagePart) {
      console.log('No image part found in response');
      return NextResponse.json(
        { success: false, error: 'No image data in response' },
        { status: 500 }
      );
    }

    // Try different possible data structures
    const imageData = imagePart.inlineData?.data || 
                     imagePart.inline_data?.data || 
                     imagePart.imageData || 
                     imagePart.image_data ||
                     imagePart.data;

    if (!imageData) {
      console.log('No image data found in part:', imagePart);
      return NextResponse.json(
        { success: false, error: 'No image data in response' },
        { status: 500 }
      );
    }

    const responseData: GenerationResponse = {
      success: true,
      image: imageData,
      prompt: compiledGraph.megaPrompt,
    };

    return NextResponse.json(responseData);

  } catch (error: any) {
    console.error('Generation error:', error);
    
    let errorMessage = 'Unknown error occurred';
    let statusCode = 500;
    
    if (error.status === 429) {
      errorMessage = 'Rate limit exceeded. Please wait a few minutes before trying again. Free tier has limited requests per day.';
      statusCode = 429;
    } else if (error.status === 400) {
      errorMessage = 'Invalid request. Please check your input and try again.';
      statusCode = 400;
    } else if (error.status === 401) {
      errorMessage = 'Invalid API key. Please check your Gemini API key.';
      statusCode = 401;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: errorMessage,
        details: error.status === 429 ? 'Consider upgrading to a paid tier for higher limits' : undefined
      },
      { status: statusCode }
    );
  }
}

// Handle preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
