'use client';

import React, { useState } from 'react';
import ImageUpload from '@/components/ImageUpload';
import PromptInput from '@/components/PromptInput';
import GeneratedImage from '@/components/GeneratedImage';
import { GraphCompiler } from '@/lib/graph-compiler';
import { Graph, GenerationResponse } from '@/types/graph';

export default function HomePage() {
  const [formData, setFormData] = useState({
    initialImage: null as File | null,
    productImage: null as File | null,
    backgroundImage: null as File | null,
    productPrompt: '',
    backgroundPrompt: '',
    stylePrompt: 'Super realistic, 4K, professional photography, cinematic lighting',
    cameraPrompt: '50mm lens, cinematic angle, shallow depth of field',
  });

  const [result, setResult] = useState<GenerationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageSelect = (type: 'initial' | 'product' | 'background') => (file: File | null) => {
    setFormData(prev => ({
      ...prev,
      [`${type}Image`]: file,
    }));
  };

  const handlePromptChange = (field: string) => (value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleGenerate = async () => {
    if (!formData.initialImage) {
      setError('Initial image is required');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Create graph from form data
      const graph: Graph = {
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
              prompt: formData.productPrompt || 'Product should be naturally integrated into the scene',
              weight: 0.8,
              placement: 'hand',
            },
          },
          {
            id: 'n3',
            type: 'Background',
            params: {
              prompt: formData.backgroundPrompt || 'Professional studio background with soft lighting',
              weight: 0.9,
              blendMode: 'seamless',
            },
          },
          {
            id: 'n4',
            type: 'Style',
            params: {
              prompt: formData.stylePrompt,
              weight: 1.0,
            },
          },
          {
            id: 'n5',
            type: 'Camera',
            params: {
              prompt: formData.cameraPrompt,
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

      // Prepare form data for API
      const submitData = new FormData();
      submitData.append('graph', JSON.stringify(graph));
      
      if (formData.initialImage) {
        submitData.append('initialImage', formData.initialImage);
      }
      if (formData.productImage) {
        submitData.append('productImage', formData.productImage);
      }
      if (formData.backgroundImage) {
        submitData.append('backgroundImage', formData.backgroundImage);
      }

      // Call API
      const response = await fetch('/api/generate', {
        method: 'POST',
        body: submitData,
      });

      const data: GenerationResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Generation failed');
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      initialImage: null,
      productImage: null,
      backgroundImage: null,
      productPrompt: '',
      backgroundPrompt: '',
      stylePrompt: 'Super realistic, 4K, professional photography, cinematic lighting',
      cameraPrompt: '50mm lens, cinematic angle, shallow depth of field',
    });
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            AI Photo Booth
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Create professional photo booth images using AI. Upload your images, 
            customize prompts, and generate stunning results with our node-based pipeline.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Form */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800 mb-6">
                Configure Your Photo
              </h2>

              <div className="space-y-6">
                {/* Initial Image */}
                <ImageUpload
                  label="Initial Image (Person/Subject)"
                  onImageSelect={handleImageSelect('initial')}
                  required
                />

                {/* Product Image */}
                <ImageUpload
                  label="Product Image (Optional)"
                  onImageSelect={handleImageSelect('product')}
                />

                <PromptInput
                  label="Product Integration Prompt"
                  value={formData.productPrompt}
                  onChange={handlePromptChange('productPrompt')}
                  placeholder="e.g., Coke can should be in person's hand, naturally positioned"
                />

                {/* Background Image */}
                <ImageUpload
                  label="Background Image (Optional)"
                  onImageSelect={handleImageSelect('background')}
                />

                <PromptInput
                  label="Background Setting Prompt"
                  value={formData.backgroundPrompt}
                  onChange={handlePromptChange('backgroundPrompt')}
                  placeholder="e.g., Top of Mount Everest, dramatic mountain landscape"
                />

                {/* Style Prompt */}
                <PromptInput
                  label="Photography Style"
                  value={formData.stylePrompt}
                  onChange={handlePromptChange('stylePrompt')}
                  placeholder="Describe the photography style and quality"
                />

                {/* Camera Prompt */}
                <PromptInput
                  label="Camera Settings"
                  value={formData.cameraPrompt}
                  onChange={handlePromptChange('cameraPrompt')}
                  placeholder="Describe camera settings and composition"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 mt-8">
                <button
                  onClick={handleGenerate}
                  disabled={isLoading || !formData.initialImage}
                  className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-md font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Generating...
                    </div>
                  ) : (
                    'Generate Image'
                  )}
                </button>
                
                <button
                  onClick={handleReset}
                  disabled={isLoading}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  Reset
                </button>
              </div>

              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-red-600 text-sm font-medium">{error}</p>
                  {error.includes('Rate limit') && (
                    <div className="mt-2 text-xs text-red-500">
                      <p>💡 <strong>Free Tier Limits:</strong></p>
                      <ul className="list-disc list-inside mt-1 space-y-1">
                        <li>~15-20 requests per day</li>
                        <li>2-3 requests per minute</li>
                        <li>Limited input tokens</li>
                      </ul>
                      <p className="mt-2">
                        <strong>Solutions:</strong> Wait a few minutes, or upgrade to a paid tier for higher limits.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Generated Image */}
          <div className="space-y-6">
            <GeneratedImage
              imageData={result?.image}
              prompt={result?.prompt}
              isLoading={isLoading}
              error={error}
            />

            {/* Instructions */}
            <div className="bg-white rounded-lg shadow-lg p-6 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                How to Use
              </h3>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">1</span>
                  <p>Upload an initial image of a person or subject (required)</p>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">2</span>
                  <p>Optionally add a product image and background image</p>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">3</span>
                  <p>Customize the prompts to describe how elements should be combined</p>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">4</span>
                  <p>Click Generate to create your AI photo booth image</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
