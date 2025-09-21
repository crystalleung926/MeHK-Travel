from typing import Dict, Any, List, Optional
import logging

logger = logging.getLogger(__name__)


class ToolRegistryService:
    """Service for managing and registering tools for LLM agents"""
    
    # Class-level tools dictionary shared by all instances
    _tools: Dict[str, Any] = {}
    
    def __init__(self):
        # Tools are registered at class level, not instance level
        self._register_all_tools()
    
    def _register_all_tools(self):
        """Register all available tools from the tools module"""
        try:
            from .chat.tools import TOOLS
            self._tools.update(TOOLS)
            logger.info(f"Successfully registered {len(TOOLS)} tools from tools module")
        except ImportError as e:
            logger.error(f"Failed to import tools from tools module: {e}")
        except Exception as e:
            logger.error(f"Error registering tools: {e}")
    
    def register_tool(self, tool_name: str, tool_func: callable) -> bool:
        """Register a new tool"""
        try:
            self._tools[tool_name] = tool_func
            logger.info(f"Tool {tool_name} registered successfully")
            return True
        except Exception as e:
            logger.error(f"Failed to register tool {tool_name}: {e}")
            return False
    
    def get_tool(self, tool_name: str) -> Optional[callable]:
        """Get a specific tool by name"""
        return self._tools.get(tool_name)
    
    def get_all_tools(self) -> List[callable]:
        """Get all registered tools as a list"""
        return list(self._tools.values())
    
    def get_tool_names(self) -> List[str]:
        """Get list of all tool names"""
        return list(self._tools.keys())