# Sama Yéere - Tailoring Management System

## Overview

Sama Yéere is a voice-enabled tailoring management application designed specifically for Senegalese tailors and clients. The system addresses the unique challenge of serving users with varying literacy levels by providing intuitive voice and photo-based interactions alongside traditional text interfaces. The application supports both Wolof and French languages and focuses on simplifying order management, measurement collection, and client communication for small tailoring businesses.

The platform enables tailors to manage customer orders through voice commands, automated AI measurement extraction from photos/videos, and intelligent scheduling. Clients can place orders using voice recordings or photo submissions, making the system accessible to non-literate users while maintaining professional workflow management for tailors.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Technology Stack**: React with TypeScript using Vite as the build tool
- **UI Framework**: Shadcn/ui components built on Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with custom design system inspired by Senegalese aesthetics
- **State Management**: TanStack Query for server state and React Context for user management
- **Routing**: Wouter for lightweight client-side routing

### Component Design System
- **Accessibility-First**: Large touch targets (minimum 48px), high contrast colors, voice-guided navigation
- **Cultural Theming**: Senegalese-inspired color palette with terracotta, indigo, and warm sand tones
- **Voice-Centric Interface**: Prominent microphone buttons with pulsing animations and audio feedback
- **Responsive Design**: Mobile-first approach with desktop compatibility

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **File Handling**: Multer for audio/image uploads with organized storage structure
- **API Design**: RESTful endpoints with comprehensive error handling and validation using Zod schemas

### Data Models
The system uses a relational database structure with the following core entities:
- **Users**: Supports both tailor and client roles with language preferences
- **Orders**: Central business entity linking clients to tailors with status tracking
- **Measurements**: Stores body measurements with extraction method tracking
- **Voice Recordings**: Audio files with transcription and processing metadata
- **Images**: Photo/video files for measurement extraction
- **Communications**: Order-related message history

### AI Integration Architecture
- **Voice Processing**: OpenAI Whisper API for multi-language transcription (Wolof/French)
- **Content Extraction**: GPT models for extracting structured order information from voice/text
- **Image Analysis**: Computer vision for automated measurement extraction from photos
- **Confidence Scoring**: AI predictions include confidence levels for quality control

### Storage Strategy
- **Database**: Neon PostgreSQL for structured data with connection pooling
- **File Storage**: Local filesystem with organized directory structure for audio/images
- **Session Management**: PostgreSQL-backed sessions with connect-pg-simple

## External Dependencies

### Core Infrastructure
- **Database**: Neon PostgreSQL serverless database with connection pooling
- **File Storage**: Local filesystem with Express static file serving

### AI Services
- **OpenAI API**: GPT-4 models for content extraction and Whisper for voice transcription
- **Voice Processing**: Browser MediaRecorder API for audio capture

### UI and Frontend Libraries
- **Component Library**: Radix UI primitives for accessible interactive components
- **Styling**: Tailwind CSS with custom configuration for Senegalese design aesthetics
- **Icons**: Lucide React for consistent iconography
- **State Management**: TanStack Query for server state synchronization

### Development Tools
- **Build System**: Vite with TypeScript support and hot module replacement
- **Database Migration**: Drizzle Kit for schema management and migrations
- **Type Safety**: Zod for runtime validation and TypeScript for compile-time safety
- **Code Quality**: ESLint integration through Vite plugins

### Communication Infrastructure
- **SMS/WhatsApp Integration**: Planned integration with Senegalese mobile payment providers (Wave, Orange Money, Free Money)
- **Voice Synthesis**: Text-to-speech capabilities for audio confirmations in local languages

The architecture prioritizes accessibility, cultural sensitivity, and offline-capable design to serve users with varying technical literacy levels while maintaining professional business management capabilities for tailors.