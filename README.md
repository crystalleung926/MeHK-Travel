# 🌟 MegaAI - AI-Powered Travel Assistant

[![Live Demo](https://img.shields.io/badge/Live%20Demo-mega--ai.florza.io-blue?style=for-the-badge&logo=globe)](https://mega-ai.florza.io)
[![Tech Stack](https://img.shields.io/badge/Tech%20Stack-React%20%7C%20Python%20%7C%20AWS-orange?style=for-the-badge)]()

> An intelligent travel companion that combines AI navigation, itinerary planning, and smart recommendations to make your Hong Kong adventures seamless and personalized.

**🏆 Developed in 3 weeks** - A comprehensive AI-powered travel solution showcasing rapid development and technical innovation.

## 🚀 Live Demo

**Experience MegaAI now:** [mega-ai.florza.io](https://mega-ai.florza.io)

---

## 🌟 Core Features

### 🗺 AI Navigation Assistant
- **Real-time Navigation**: Provides optimal routes considering weather and traffic conditions
- **Voice Control**: Supports natural language queries like "I want to go to XXX, how do I get there?" and "What's nearby?"
- **Weather-Aware**: Smart suggestions for weather changes (e.g., "It's raining ☔, where can I go to stay dry?")
- **Interactive Maps**: Displays route paths with recommended events and points of interest

### 🎯 AI Itinerary Planning
- **Personalized Planning**: Input "I'm going to Ocean Park tomorrow, from X to Y time, budget Z dollars" → System auto-generates complete itinerary
- **Flexible Adjustments**: AI provides instant alternative plans when weather changes or unexpected events occur
- **Multi-factor Integration**: Seamlessly combines transportation + activity timing + budget constraints

### 🌐 AI Smart Recommendations
- **Event Discovery**: AI searches and curates real-time activity recommendations
- **Dining & Entertainment**: Ask "I want afternoon tea, any recommendations?" → Get nearby restaurants with reviews
- **One-Click Integration**: Activities can be instantly added to your map itinerary

---

## 🛠 Technology Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **React i18next** for internationalization (English, 简体中文, 繁體中文)
- **Google Maps API** for interactive mapping
- **Web Speech API** for voice recognition and synthesis

### Backend
- **Python Flask** with async support
- **Google Cloud APIs** (Speech-to-Text, Text-to-Speech, Places)
- **Milvus Vector Database** for AI embeddings
- **PostgreSQL** for data persistence

### AI & ML
- **Large Language Models** for natural language processing
- **Vector Search** for intelligent recommendations
- **Real-time Weather Integration**
- **Multi-language Support** with automatic voice language detection

### Infrastructure
- **Docker** containerization
- **Nginx** reverse proxy
- **Multi-environment** configuration (dev/prod)

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.9+
- Docker & Docker Compose
- Google Cloud API credentials

### Installation

**Note**: This setup is for hackathon evaluation purposes only.

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/mega-ai.git
   cd mega-ai
   ```

2. **Set up environment variables**
   ```bash
   cp backend/env.example backend/.env
   cp frontend/env.example frontend/.env
   # Edit the .env files with your API keys
   ```

3. **Start with Docker Compose**
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

### Required API Keys
- Google Cloud Speech-to-Text API
- Google Cloud Text-to-Speech API
- Google Maps API
- OpenWeatherMap API

---

## 🌍 Internationalization

MegaAI supports multiple languages with automatic voice language detection:

- 🇺🇸 **English** - Full voice and text support
- 🇨🇳 **简体中文** - Complete Chinese interface
- 🇭🇰 **繁體中文** - Traditional Chinese with Cantonese voice support

The system automatically detects your language preference and adjusts both the interface and voice recognition accordingly.

---

## 🎯 Key Features in Detail

### Voice-First Experience
- **Natural Language Processing**: Understand complex travel queries
- **Multi-language Voice**: Automatically adapts to your selected language
- **Context-Aware Responses**: Remembers your preferences and location

### Smart Recommendations
- **Weather-Adaptive**: Suggests indoor activities during rain
- **Budget-Conscious**: Filters recommendations by your spending preferences
- **Time-Optimized**: Considers opening hours and travel time

### Seamless Integration
- **Real-time Updates**: Live weather and traffic data
- **Social Features**: Share itineraries and recommendations
- **Offline Support**: Core features work without internet

---

## 📱 Mobile-First Design

MegaAI is designed with mobile users in mind:
- **Responsive Layout**: Optimized for all screen sizes
- **Touch-Friendly**: Intuitive gestures and interactions
- **Fast Loading**: Optimized performance on mobile networks
- **Progressive Web App**: Install as a native app

---

## 🤝 Contributing

**Note**: This repository is currently public for hackathon evaluation only. 

- **Feedback Welcome**: We appreciate bug reports and feature suggestions
- **Code Contributions**: Limited during hackathon period
- **Post-Hackathon**: Repository will transition to private for business development

For collaboration opportunities, please contact the project maintainers directly.

---

## 📄 License & Usage

**⚠️ Important Notice:** This project is currently public for hackathon purposes only. This is a business project and the codebase is proprietary.

- **Hackathon Period**: Public access for AWS AI Hackathon 2024
- **Post-Hackathon**: Repository will be made private
- **Commercial Use**: Not permitted without explicit authorization
- **Code Usage**: For demonstration and evaluation purposes only

For licensing inquiries or business partnerships, please contact the project maintainers.

---

## 🙏 Acknowledgments

- **AWS AI Hackathon 2024** for providing the platform to showcase this project
- **Google Cloud Platform** for AI and mapping services
- **OpenWeatherMap** for weather data
- **Hong Kong Tourism Board** for local event data
- **Development Team** for delivering this comprehensive solution in just 3 weeks
- **Hackathon Community** for feedback and suggestions

---

## 📞 Support

- **Live Demo**: [mega-ai.florza.io](https://mega-ai.florza.io)
- **Email**: info@florza.io

---

<div align="center">

**AWS AI Hackathon Hong Kong**

**Made with ❤️ for Hong Kong travelers**

*This project is temporarily public for hackathon evaluation purposes*

</div>
