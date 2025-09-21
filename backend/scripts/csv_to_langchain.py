#!/usr/bin/env python3
"""
CSV to LangChain Converter

Simple script to convert CSV events to LangChain documents and import them.
One file that does everything you need.
"""

import sys
import os
import logging
import pandas as pd
from pathlib import Path
from typing import List, Dict, Any, Optional

# Add the app directory to the Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from langchain.schema import Document
from langchain_community.vectorstores import FAISS
from langchain_openai import OpenAIEmbeddings
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from typing import List
import requests

# Configure logging
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


class SimpleEmbeddings:
    """Simple fallback embeddings that creates basic vectors."""
    
    def __init__(self, dimension: int = 384):
        self.dimension = dimension
    
    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        """Create simple embeddings based on text content."""
        embeddings = []
        for text in texts:
            # Create a simple hash-based embedding
            import hashlib
            hash_obj = hashlib.md5(text.encode())
            hash_bytes = hash_obj.digest()
            
            # Convert hash to vector
            vector = []
            for i in range(0, len(hash_bytes), 4):
                chunk = hash_bytes[i:i+4]
                if len(chunk) == 4:
                    value = int.from_bytes(chunk, byteorder='big')
                    vector.append((value % 1000) / 1000.0)  # Normalize to 0-1
            
            # Pad or truncate to desired dimension
            while len(vector) < self.dimension:
                vector.append(0.0)
            vector = vector[:self.dimension]
            
            embeddings.append(vector)
        return embeddings
    
    def embed_query(self, text: str) -> List[float]:
        """Create embedding for a single query."""
        return self.embed_documents([text])[0]


class SimpleCSVToLangChain:
    """Simple converter from CSV to LangChain documents."""
    
    def __init__(self, api_key: str = None, use_huggingface: bool = True):
        """
        Initialize the converter.
        
        Args:
            api_key: API key (if None, will try to get from env)
            use_huggingface: If True, use Hugging Face; if False, use OpenAI
        """
        if not use_huggingface:
            self.api_key = api_key or os.getenv('OPENAI_API_KEY')
            if not self.api_key:
                logger.warning("No OpenAI API key found. Set OPENAI_API_KEY environment variable.")
        
        self.embeddings = None
        self.vector_store = None
        self.documents = []
        self.use_huggingface = use_huggingface
        
        if use_huggingface:
            # Use Hugging Face embeddings (free!)
            logger.info("Using Hugging Face embeddings (free, no API key required)")
            try:
                self.embeddings = HuggingFaceEmbeddings(
                    model_name="sentence-transformers/all-MiniLM-L6-v2",
                    model_kwargs={'device': 'cpu'},  # Use CPU to avoid GPU requirements
                    encode_kwargs={'normalize_embeddings': True}
                )
                logger.info("Hugging Face embeddings loaded successfully")
            except Exception as e:
                logger.error(f"Failed to load Hugging Face embeddings: {e}")
                logger.info("Falling back to simple hash-based embeddings...")
                # Fallback to simple embeddings
                self.embeddings = SimpleEmbeddings(dimension=384)
        elif self.api_key:
            self.embeddings = OpenAIEmbeddings(openai_api_key=self.api_key)
    
    def read_csv_events(self, csv_file: str, encoding: str = 'utf-8') -> List[Dict[str, Any]]:
        """
        Read events from CSV file.
        
        Args:
            csv_file: Path to CSV file
            encoding: File encoding
            
        Returns:
            List of event dictionaries
        """
        try:
            logger.info(f"Reading CSV file: {csv_file}")
            df = pd.read_csv(csv_file, encoding=encoding)
            
            # Ensure time and date columns are treated as strings to avoid float conversion
            time_columns = ['Time_Start', 'Time_End', 'Date_Start', 'Date_End']
            for col in time_columns:
                if col in df.columns:
                    df[col] = df[col].astype(str).replace('nan', '')
            
            # Convert to list of dictionaries
            events = df.to_dict('records')
            logger.info(f"Read {len(events)} events from CSV")
            
            # Debug: Check first event's data types
            if events:
                first_event = events[0]
                logger.info(f"Sample event data types: {[(k, type(v).__name__) for k, v in first_event.items()]}")
            
            return events
            
        except Exception as e:
            logger.error(f"Error reading CSV file: {str(e)}")
            return []
    
    def event_to_document(self, event: Dict[str, Any], index: int) -> Document:
        """
        Convert a single event to LangChain document.
        
        Args:
            event: Event dictionary from CSV
            index: Event index
            
        Returns:
            LangChain Document
        """
        try:
            # Create comprehensive text content
            text_parts = []
            
            # Add each field with label
            field_labels = {
                'Event_Name': 'Event Name',
                'Event_Type': 'Event Type', 
                'Date_Start': 'Start Date',
                'Date_End': 'End Date',
                'Time_Start': 'Start Time',
                'Time_End': 'End Time',
                'Price': 'Price',
                'Location': 'Location',
                'Directions': 'Directions',
                'URL': 'Website'
            }
            
            for field, label in field_labels.items():
                value = event.get(field, '')
                if pd.notna(value) and value != '':
                    # Format price
                    if field == 'Price' and isinstance(value, (int, float)):
                        if value > 0:
                            value = f"${value:.2f}"
                        else:
                            value = "Free"
                    
                    text_parts.append(f"{label}: {value}")
            
            # Create main text
            main_text = " | ".join(text_parts)
            
            # Add descriptive text for better semantic search
            event_name = event.get('Event_Name', 'Event')
            event_type = event.get('Event_Type', 'Event')
            location = event.get('Location', 'Unknown Location')
            price = event.get('Price', 0)
            
            descriptive_text = f"This is a {event_type.lower()} event called {event_name} located at {location}"
            if price and price > 0:
                descriptive_text += f" with a price of ${price:.2f}"
            else:
                descriptive_text += " that is free to attend"
            
            full_text = f"{main_text} | {descriptive_text}"
            
            # Create metadata with all important fields - ensure proper string formatting
            def safe_str(value):
                """Convert value to string, handling NaN and None values"""
                if pd.isna(value) or value is None or value == '':
                    return ''
                return str(value)
            
            metadata = {
                'event_id': f"event_{index+1:02d}",
                'event_name': event_name,
                'event_type': event_type,
                'location': location,
                'price': price,
                'date_start': safe_str(event.get('Date_Start', '')),
                'date_end': safe_str(event.get('Date_End', '')),
                'time_start': safe_str(event.get('Time_Start', '')),
                'time_end': safe_str(event.get('Time_End', '')),
                'directions': safe_str(event.get('Directions', '')),
                'url': safe_str(event.get('URL', '')),
                'original_data': event  # Keep all original CSV data
            }
            
            # Create document
            document = Document(
                page_content=full_text,
                metadata=metadata
            )
            
            return document
            
        except Exception as e:
            logger.error(f"Error converting event {index} to document: {str(e)}")
            return None
    
    def convert_csv_to_documents(self, csv_file: str, encoding: str = 'utf-8') -> List[Document]:
        """
        Convert entire CSV file to LangChain documents.
        
        Args:
            csv_file: Path to CSV file
            encoding: File encoding
            
        Returns:
            List of LangChain Documents
        """
        try:
            # Read events from CSV
            events = self.read_csv_events(csv_file, encoding)
            if not events:
                return []
            
            # Convert each event to document
            documents = []
            for i, event in enumerate(events):
                doc = self.event_to_document(event, i)
                if doc:
                    documents.append(doc)
            
            self.documents = documents
            logger.info(f"Converted {len(documents)} events to LangChain documents")
            
            return documents
            
        except Exception as e:
            logger.error(f"Error converting CSV to documents: {str(e)}")
            return []
    
    def create_vector_store(self, documents: List[Document] = None) -> FAISS:
        """
        Create vector store from documents.
        
        Args:
            documents: List of documents (if None, uses self.documents)
            
        Returns:
            FAISS vector store
        """
        try:
            if not self.embeddings:
                logger.error("No embeddings available. Need OpenAI API key.")
                return None
            
            docs = documents or self.documents
            if not docs:
                logger.error("No documents available")
                return None
            
            # Create text splitter
            text_splitter = RecursiveCharacterTextSplitter(
                chunk_size=1000,
                chunk_overlap=200,
                length_function=len,
                separators=["\n\n", "\n", " | ", " ", ""]
            )
            
            # Split documents
            split_docs = text_splitter.split_documents(docs)
            logger.info(f"Split {len(docs)} documents into {len(split_docs)} chunks")
            
            # Create vector store
            vector_store = FAISS.from_documents(split_docs, self.embeddings)
            self.vector_store = vector_store
            
            logger.info("Vector store created successfully!")
            return vector_store
            
        except Exception as e:
            logger.error(f"Error creating vector store: {str(e)}")
            return None
    
    def import_to_milvus(self, csv_file: str, encoding: str = 'utf-8') -> bool:
        """
        Import events from CSV to Milvus using LangChain documents with embeddings.
        
        Args:
            csv_file: Path to CSV file
            encoding: File encoding
            
        Returns:
            bool: True if successful, False otherwise
        """
        try:
            # Import Milvus modules
            sys.path.append(os.path.join(os.path.dirname(__file__), '..'))
            from langchain_community.vectorstores import Milvus
            
            # Read events from CSV
            events = self.read_csv_events(csv_file, encoding)
            if not events:
                logger.error("No events to import")
                return False
            
            # Convert events to LangChain documents
            documents = []
            for i, event in enumerate(events):
                doc = self.event_to_document(event, i)
                if doc:
                    documents.append(doc)
            
            if not documents:
                logger.error("No documents created")
                return False
            
            logger.info(f"Created {len(documents)} LangChain documents")
            
            # Create Milvus vector store with embeddings
            if not self.embeddings:
                logger.error("No embeddings available. Need API key for vector embeddings.")
                return False
            
            # Create Milvus vector store
            vector_store = Milvus.from_documents(
                documents=documents,
                embedding=self.embeddings,
                connection_args={
                    "host": "localhost",
                    "port": "19530"
                },
                collection_name="events",
                drop_old=True  # Drop existing collection if it exists
            )
            
            logger.info(f"Successfully imported {len(documents)} events to Milvus with vector embeddings")
            return True
            
        except Exception as e:
            logger.error(f"Error importing to Milvus: {str(e)}")
            return False
    
    def _generate_search_text(self, event: Dict[str, Any]) -> str:
        """Generate searchable text for an event."""
        try:
            text_parts = []
            
            # Add main event information
            if event.get('Event_Name'):
                text_parts.append(f"Event: {event['Event_Name']}")
            if event.get('Event_Type'):
                text_parts.append(f"Type: {event['Event_Type']}")
            if event.get('Location'):
                text_parts.append(f"Location: {event['Location']}")
            
            # Add date and time information
            if event.get('Date_Start'):
                text_parts.append(f"Date: {event['Date_Start']}")
            if event.get('Date_End') and event['Date_End'] != event.get('Date_Start'):
                text_parts.append(f"End Date: {event['Date_End']}")
            if event.get('Time_Start'):
                text_parts.append(f"Time: {event['Time_Start']}")
            if event.get('Time_End'):
                text_parts.append(f"End Time: {event['Time_End']}")
            
            # Add price information
            price = event.get('Price')
            if price and pd.notna(price) and price > 0:
                text_parts.append(f"Price: ${price:.2f}")
            else:
                text_parts.append("Price: Free")
            
            # Add additional information
            if event.get('Directions'):
                text_parts.append(f"Directions: {event['Directions']}")
            if event.get('URL'):
                text_parts.append(f"Website: {event['URL']}")
            
            return " | ".join(text_parts)
            
        except Exception as e:
            logger.error(f"Error generating search text: {str(e)}")
            return str(event.get('Event_Name', 'Event'))
    
    def search_events(self, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Search events using natural language.
        
        Args:
            query: Search query
            top_k: Number of results
            
        Returns:
            List of matching events
        """
        try:
            if not self.vector_store:
                logger.error("No vector store available")
                return []
            
            # Perform search
            docs_with_scores = self.vector_store.similarity_search_with_score(query, k=top_k)
            
            # Format results
            results = []
            for i, (doc, score) in enumerate(docs_with_scores):
                result = {
                    'rank': i + 1,
                    'event_name': doc.metadata.get('event_name', 'Unknown'),
                    'event_type': doc.metadata.get('event_type', 'Unknown'),
                    'location': doc.metadata.get('location', 'Unknown'),
                    'price': doc.metadata.get('price', 0),
                    'similarity_score': 1.0 - score,  # Convert distance to similarity
                    'page_content': doc.page_content,
                    'original_data': doc.metadata.get('original_data', {})
                }
                results.append(result)
            
            logger.info(f"Found {len(results)} events for query: '{query}'")
            return results
            
        except Exception as e:
            logger.error(f"Error searching events: {str(e)}")
            return []
    
    def save_documents(self, output_dir: str = "langchain_events"):
        """
        Save documents to files.
        
        Args:
            output_dir: Output directory
        """
        try:
            os.makedirs(output_dir, exist_ok=True)
            
            for i, doc in enumerate(self.documents):
                filename = os.path.join(output_dir, f"event_{i+1:02d}.txt")
                with open(filename, 'w', encoding='utf-8') as f:
                    f.write(f"=== EVENT {i+1} ===\n")
                    f.write(f"Content: {doc.page_content}\n\n")
                    f.write("Metadata:\n")
                    for key, value in doc.metadata.items():
                        if key != 'original_data':
                            f.write(f"  {key}: {value}\n")
            
            logger.info(f"Saved {len(self.documents)} documents to {output_dir}/")
            
        except Exception as e:
            logger.error(f"Error saving documents: {str(e)}")
    
    def get_statistics(self) -> Dict[str, Any]:
        """Get conversion statistics."""
        return {
            'total_events': len(self.documents),
            'vector_store_created': self.vector_store is not None,
            'embeddings_available': self.embeddings is not None,
            'embedding_type': 'Hugging Face' if self.use_huggingface else 'OpenAI'
        }


def main():
    """Main function."""
    import argparse
    
    parser = argparse.ArgumentParser(description='Convert CSV events to LangChain documents and/or import to Milvus')
    parser.add_argument('csv_file', help='Path to CSV events file')
    parser.add_argument('--output-dir', default='langchain_events', help='Output directory for LangChain docs')
    parser.add_argument('--encoding', default='utf-8', help='CSV encoding')
    parser.add_argument('--api-key', help='API key (OpenAI only)')
    parser.add_argument('--use-openai', action='store_true', help='Use OpenAI instead of Hugging Face')
    parser.add_argument('--test-search', action='store_true', help='Test search after conversion')
    parser.add_argument('--import-milvus', action='store_true', help='Import events to Milvus database')
    parser.add_argument('--langchain-only', action='store_true', help='Only create LangChain documents (no Milvus)')
    
    args = parser.parse_args()
    
    # Check if CSV file exists
    if not os.path.exists(args.csv_file):
        print(f"❌ CSV file not found: {args.csv_file}")
        return
    
    if not args.csv_file.lower().endswith('.csv'):
        print("❌ File must be a CSV file (.csv extension)")
        return
    
    # Initialize converter
    converter = SimpleCSVToLangChain(api_key=args.api_key, use_huggingface=not args.use_openai)
    
    print("🚀 Starting CSV processing...")
    
    # Convert CSV to documents
    documents = converter.convert_csv_to_documents(args.csv_file, args.encoding)
    
    if not documents:
        print("❌ No documents created. Check your CSV file format.")
        return
    
    print(f"✅ Converted {len(documents)} events to LangChain documents")
    
    # Save documents
    converter.save_documents(args.output_dir)
    print(f"✅ Documents saved to {args.output_dir}/")
    
    # Import to Milvus if requested
    if args.import_milvus and not args.langchain_only:
        print("\n🗄️  Importing events to Milvus...")
        success = converter.import_to_milvus(args.csv_file, args.encoding)
        if success:
            print("✅ Events successfully imported to Milvus")
            print("   You can now use EventService for vector search!")
        else:
            print("❌ Failed to import events to Milvus")
    
    # Create LangChain vector store (if embeddings available and not Milvus-only)
    if converter.embeddings and not args.import_milvus:
        vector_store = converter.create_vector_store()
        if vector_store:
            print("✅ LangChain vector store created for semantic search")
            
            # Test search if requested
            if args.test_search:
                print("\n🔍 Testing search functionality...")
                test_queries = [
                    "introduce me 5 events related to music",
                    "show me food festivals",
                    "find me art exhibitions",
                    "I want free events",
                    "events in Tokyo"
                ]
                
                for query in test_queries:
                    print(f"\nQuery: '{query}'")
                    results = converter.search_events(query, top_k=3)
                    for result in results:
                        print(f"  {result['rank']}. {result['event_name']} - {result['event_type']} - {result['location']}")
        else:
            print("❌ Failed to create LangChain vector store")
    elif not converter.embeddings and not args.import_milvus:
        if converter.use_huggingface:
            print("⚠️  Hugging Face embeddings failed to load. LangChain vector store not created.")
        else:
            print("⚠️  No OpenAI API key provided. LangChain vector store not created.")
            print("   Set OPENAI_API_KEY environment variable or use --api-key")
    
    # Show statistics
    stats = converter.get_statistics()
    print(f"\n📊 Statistics:")
    print(f"   Total events: {stats['total_events']}")
    print(f"   Vector store: {'✅' if stats['vector_store_created'] else '❌'}")
    print(f"   Embeddings: {'✅' if stats['embeddings_available'] else '❌'}")
    
    # Show usage examples
    if args.import_milvus:
        print(f"\n💡 Usage Examples:")
        print(f"   from app.services.event_service import EventService")
        print(f"   event_service = EventService()")
        print(f"   results = event_service.search_events_by_description('introduce me 10 events related to music', query_vector)")
    
    print("\n🎉 Processing completed!")


if __name__ == '__main__':
    main()
