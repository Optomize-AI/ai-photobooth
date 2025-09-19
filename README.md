# AI Photo Booth MVP

A minimal node-based image generation MVP that uses the Gemini API (Nano Banana) to create professional photo booth images.

## Features

- **Node-based Pipeline**: Define image generation workflows using a graph of nodes
- **Multi-image Input**: Support for up to 3 images (initial, product, background)
- **Prompt Compilation**: Automatically merges prompts from different nodes
- **Real-time Generation**: Generate images using Gemini 2.5 Flash Image API
- **Modern UI**: Clean, responsive interface built with Next.js and Tailwind CSS

## Node Types

- **InitialImage**: Base subject/person for the photo
- **ProductImage**: Product to integrate into the scene
- **Background**: Background setting or scene
- **Style**: Photography style and quality settings
- **Camera**: Camera settings and composition

## Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Set up Environment Variables**
   ```bash
   cp env.example .env.local
   # Add your Gemini API key to .env.local
   ```

3. **Run Development Server**
   ```bash
   npm run dev
   ```

4. **Open in Browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. Upload an initial image (required)
2. Optionally add product and background images
3. Customize prompts for each element
4. Click "Generate Image" to create your AI photo booth image
5. Download the result

## API Endpoints

- `POST /api/generate` - Generate image from graph and uploaded files

## Project Structure

```
├── app/
│   ├── api/generate/route.ts    # Gemini API integration
│   ├── globals.css              # Global styles
│   ├── layout.tsx               # Root layout
│   └── page.tsx                 # Main application page
├── components/
│   ├── GeneratedImage.tsx       # Image display component
│   ├── ImageUpload.tsx          # File upload component
│   └── PromptInput.tsx          # Text input component
├── lib/
│   └── graph-compiler.ts        # Graph compilation logic
├── types/
│   └── graph.ts                 # TypeScript interfaces
└── package.json
```

## Graph Schema

The application uses a JSON-based graph schema to define the image generation pipeline:

```json
{
  "nodes": [
    {
      "id": "n1",
      "type": "InitialImage",
      "params": {
        "prompt": "A person posing for a photo",
        "weight": 1.0
      }
    }
  ],
  "edges": [
    { "from": "n1", "to": "n2" }
  ]
}
```

## Development

This is an MVP focused on validating the core image generation pipeline. Future phases will include:

- S3 integration for image storage
- Job queuing and retries
- Authentication and multi-tenant support
- Advanced node types (Face, Lighting, Pose, Text)
- Admin dashboard and branding customization

## License

MIT

