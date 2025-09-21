import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, MapPin, DollarSign, Globe, Image as ImageIcon } from 'lucide-react';

export interface EventFormData {
  name: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  price: string;
  event_type: string;
  category: string;
  url: string;
  image: string;
  isFree: boolean;
  isOutdoor: boolean;
  isIndoor: boolean;
  coordinates?: {
    x: number;
    y: number;
  };
}

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (eventData: EventFormData) => void;
  selectedDate: string;
  existingEvents: Array<{
    id: string;
    startTime: string;
    endTime: string;
    name: string;
  }>;
}

const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  onClose,
  onSave,
  selectedDate,
  existingEvents
}) => {
  const [formData, setFormData] = useState<EventFormData>({
    name: '',
    description: '',
    location: '',
    startTime: '09:00',
    endTime: '10:00',
    price: '0',
    event_type: 'general',
    category: 'general',
    url: '',
    image: '',
    isFree: false,
    isOutdoor: false,
    isIndoor: false,
    coordinates: undefined
  });

  const [timeConflict, setTimeConflict] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Check for time conflicts
  useEffect(() => {
    if (formData.startTime && formData.endTime) {
      const conflict = checkTimeConflict(formData.startTime, formData.endTime);
      setTimeConflict(conflict);
    }
  }, [formData.startTime, formData.endTime, existingEvents]);

  const checkTimeConflict = (startTime: string, endTime: string): string | null => {
    const newStart = timeToMinutes(startTime);
    const newEnd = timeToMinutes(endTime);

    if (newStart >= newEnd) {
      return '結束時間必須晚於開始時間';
    }

    for (const event of existingEvents) {
      const existingStart = timeToMinutes(event.startTime);
      const existingEnd = timeToMinutes(event.endTime);

      // Check for overlap
      if ((newStart < existingEnd && newEnd > existingStart)) {
        return `與現有活動 "${event.name}" 時間衝突 (${event.startTime} - ${event.endTime})`;
      }
    }

    return null;
  };

  const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const handleInputChange = (field: keyof EventFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = '活動名稱不能為空';
    }
    if (!formData.location.trim()) {
      newErrors.location = '地點不能為空';
    }
    if (!formData.startTime) {
      newErrors.startTime = '開始時間不能為空';
    }
    if (!formData.endTime) {
      newErrors.endTime = '結束時間不能為空';
    }
    if (timeConflict) {
      newErrors.timeConflict = timeConflict;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (validateForm()) {
      onSave(formData);
      onClose();
      // Reset form
      setFormData({
        name: '',
        description: '',
        location: '',
        startTime: '09:00',
        endTime: '10:00',
        price: '0',
        event_type: 'general',
        category: 'general',
        url: '',
        image: '',
        isFree: false,
        isOutdoor: false,
        isIndoor: false,
        coordinates: undefined
      });
      setErrors({});
      setTimeConflict(null);
    }
  };

  const handleClose = () => {
    onClose();
    setErrors({});
    setTimeConflict(null);
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-in fade-in duration-300"
      onClick={handleClose}
    >
      <div 
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto transform transition-all duration-300 ease-out sm:mx-4 animate-in zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">新增活動</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <div className="p-6 space-y-6">
          {/* Date Display */}
          <div className="bg-pink-50 rounded-lg p-4">
            <div className="flex items-center space-x-2 text-pink-700">
              <Calendar className="w-5 h-5" />
              <span className="font-medium">
                {new Date(selectedDate).toLocaleDateString('zh-TW', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  weekday: 'long'
                })}
              </span>
            </div>
          </div>

          {/* Event Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              活動名稱 *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                errors.name ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="輸入活動名稱"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              描述
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
              rows={3}
              placeholder="輸入活動描述"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              地點 *
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                  errors.location ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="輸入地點"
              />
            </div>
            {errors.location && <p className="text-red-500 text-xs mt-1">{errors.location}</p>}
          </div>

          {/* Coordinates */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              地圖座標 (可選)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">經度 (X)</label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates?.x || ''}
                  onChange={(e) => {
                    const x = parseFloat(e.target.value);
                    setFormData(prev => ({
                      ...prev,
                      coordinates: {
                        x: isNaN(x) ? 0 : x,
                        y: prev.coordinates?.y || 0
                      }
                    }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
                  placeholder="114.1694"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">緯度 (Y)</label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates?.y || ''}
                  onChange={(e) => {
                    const y = parseFloat(e.target.value);
                    setFormData(prev => ({
                      ...prev,
                      coordinates: {
                        x: prev.coordinates?.x || 0,
                        y: isNaN(y) ? 0 : y
                      }
                    }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
                  placeholder="22.3193"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              輸入座標後，活動將在地圖上顯示位置標記
            </p>
          </div>

          {/* Time Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                開始時間 *
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => handleInputChange('startTime', e.target.value)}
                  className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                    errors.startTime ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
              </div>
              {errors.startTime && <p className="text-red-500 text-xs mt-1">{errors.startTime}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                結束時間 *
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => handleInputChange('endTime', e.target.value)}
                  className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                    errors.endTime ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
              </div>
              {errors.endTime && <p className="text-red-500 text-xs mt-1">{errors.endTime}</p>}
            </div>
          </div>

          {/* Time Conflict Warning */}
          {timeConflict && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-center space-x-2 text-yellow-800">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                <span className="text-sm font-medium">時間衝突警告</span>
              </div>
              <p className="text-sm text-yellow-700 mt-1">{timeConflict}</p>
            </div>
          )}

          {/* Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              價格
            </label>
            <div className="flex items-center space-x-3">
              <div className="relative flex-1">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => handleInputChange('price', e.target.value)}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                  placeholder="0"
                  min="0"
                />
              </div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.isFree}
                  onChange={(e) => handleInputChange('isFree', e.target.checked)}
                  className="w-4 h-4 text-pink-600 border-gray-300 rounded focus:ring-pink-500"
                />
                <span className="text-sm text-gray-700">免費</span>
              </label>
            </div>
          </div>

          {/* Category and Type */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                類別
              </label>
              <select
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
              >
                <option value="general">一般</option>
                <option value="entertainment">娛樂</option>
                <option value="culture">文化</option>
                <option value="sports">運動</option>
                <option value="food">美食</option>
                <option value="shopping">購物</option>
                <option value="nature">自然</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                類型
              </label>
              <select
                value={formData.event_type}
                onChange={(e) => handleInputChange('event_type', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
              >
                <option value="general">一般活動</option>
                <option value="tour">導覽</option>
                <option value="workshop">工作坊</option>
                <option value="exhibition">展覽</option>
                <option value="performance">表演</option>
                <option value="meeting">會議</option>
              </select>
            </div>
          </div>

          {/* Indoor/Outdoor */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              活動性質
            </label>
            <div className="flex space-x-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.isIndoor}
                  onChange={(e) => handleInputChange('isIndoor', e.target.checked)}
                  className="w-4 h-4 text-pink-600 border-gray-300 rounded focus:ring-pink-500"
                />
                <span className="text-sm text-gray-700">室內</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.isOutdoor}
                  onChange={(e) => handleInputChange('isOutdoor', e.target.checked)}
                  className="w-4 h-4 text-pink-600 border-gray-300 rounded focus:ring-pink-500"
                />
                <span className="text-sm text-gray-700">戶外</span>
              </label>
            </div>
          </div>

          {/* URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              相關連結
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="url"
                value={formData.url}
                onChange={(e) => handleInputChange('url', e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                placeholder="https://example.com"
              />
            </div>
          </div>

          {/* Image URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              圖片連結
            </label>
            <div className="relative">
              <ImageIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="url"
                value={formData.image}
                onChange={(e) => handleInputChange('image', e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                placeholder="https://example.com/image.jpg"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={!!timeConflict}
            className="px-6 py-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-lg hover:from-pink-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
          >
            儲存活動
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventModal;
