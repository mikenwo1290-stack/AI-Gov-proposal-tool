# Gov Proposal AI - Web Interface

A comprehensive Next.js web interface for the AI-powered government proposal tool.

## Features

### 🏠 Home Page
- Modern landing page with feature overview
- Quick access to all main functions
- Statistics dashboard
- Call-to-action for creating new proposals

### 📄 Upload Page (`/upload`)
- Drag-and-drop file upload interface
- Support for PDF and DOCX files
- Real-time upload progress tracking
- Document ingestion status monitoring
- Chunk count display for each document
- Document library management

### 📋 Templates Page (`/templates`)
- DOCX template upload and management
- Automatic placeholder detection
- Template preview and testing
- Placeholder mapping interface
- Coverage badge showing filled/total placeholders
- Test document generation

### ⚙️ Instructions Page (`/instructions`)
- Instruction set management
- System prompt editor with syntax highlighting
- Guardrails configuration (content, format, compliance)
- Rule-based validation system
- JSON editor for complex guardrails
- Instruction set preview and testing

### 🧙‍♂️ New Proposal Wizard (`/new`)
Multi-step wizard for creating AI-powered proposals:

#### Step 1: Basics
- Proposal title and client information
- Submission date and company IDs
- Form validation and data collection

#### Step 2: Brief and Attachments
- Project brief textarea
- Optional file attachments
- File upload with progress tracking

#### Step 3: Choose Instruction Set
- Selection from available instruction sets
- Preview of instruction set details
- System prompt and guardrails overview

#### Step 4: AI Draft Generation
- AI-powered content generation
- Left side: Retrieved evidence from knowledge base
- Right side: Generated proposal sections
- Inline editing capabilities
- "Regenerate Section" button for each section
- Real-time content updates

#### Step 5: Template Selection
- Choose from available DOCX templates
- Placeholder coverage meter
- Map missing fields to template placeholders
- Coverage badge showing completion status

#### Step 6: Document Generation
- Generate DOCX and PDF versions
- Download links for final documents
- Document preview capabilities

## Components

### Reusable UI Components
- **CoverageBadge**: Shows filled/total placeholders with color coding
- **FileDropzone**: Drag-and-drop file upload with progress tracking
- **RegenerateSectionButton**: Button for regenerating individual sections
- **Navigation**: Responsive navigation bar with mobile support

### UI Library Components
- Button, Card, Input, Textarea, Label
- Progress bar, Badge, Progress indicators
- Consistent styling with Tailwind CSS

## Technical Stack

- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS with custom design system
- **UI Components**: Radix UI primitives
- **Icons**: Lucide React
- **File Upload**: React Dropzone
- **State Management**: React hooks (useState, useEffect)
- **TypeScript**: Full type safety throughout

## API Integration

The frontend includes comprehensive API integration utilities:

- **Document Management**: Upload, list, delete, re-index documents
- **Template Management**: Upload templates, detect placeholders, generate test docs
- **Instruction Sets**: CRUD operations for instruction sets and guardrails
- **Proposal Generation**: Draft generation, section regeneration, document creation

## Getting Started

1. Install dependencies:
```bash
pnpm install
```

2. Start the development server:
```bash
pnpm dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## Environment Variables

Create a `.env.local` file:
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Features Overview

### 🎯 Key Capabilities
- **AI-Powered Content Generation**: Leverage past proposals and instruction sets
- **Template Management**: Upload and manage DOCX templates with placeholder detection
- **Real-time Progress Tracking**: Monitor uploads, processing, and generation
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Modern UI/UX**: Clean, professional interface with smooth animations

### 🔧 Technical Features
- **Type Safety**: Full TypeScript implementation
- **Component Reusability**: Modular component architecture
- **Error Handling**: Comprehensive error states and user feedback
- **Performance**: Optimized with Next.js best practices
- **Accessibility**: WCAG compliant components

## File Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── upload/            # Document upload page
│   ├── templates/         # Template management page
│   ├── instructions/     # Instruction sets page
│   ├── new/              # Proposal creation wizard
│   └── page.tsx          # Home page
├── components/            # Reusable components
│   ├── ui/               # Base UI components
│   ├── file-dropzone.tsx # File upload component
│   ├── coverage-badge.tsx # Placeholder coverage indicator
│   └── navigation.tsx    # Navigation component
└── lib/                  # Utilities and API integration
    ├── api.ts            # API client functions
    └── utils.ts          # Utility functions
```

## Contributing

1. Follow the existing code style and patterns
2. Use TypeScript for all new code
3. Add proper error handling and loading states
4. Test components thoroughly
5. Update documentation as needed

## License

This project is part of the Gov Proposal AI system.
