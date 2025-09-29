import React from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { browserInstructionFor, type PermissionName } from '../../utils/permissionUtils';

interface PermissionDialogProps {
  open: boolean;
  permission: PermissionName;
  title?: string;
  onApprove: () => void;
  onCancel: () => void;
  onClose?: () => void;
}

const PermissionDialog: React.FC<PermissionDialogProps> = ({
  open,
  permission,
  title,
  onApprove,
  onCancel,
  onClose,
}) => {
  const { t } = useTranslation();
  
  if (!open) return null;
  const tips = browserInstructionFor(permission);
  const defaultTitle = permission === 'microphone' 
    ? t('permissions.microphone.title') 
    : t('permissions.location.title');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose || onCancel}></div>
      <div className="relative w-[92%] max-w-md rounded-2xl bg-white shadow-xl p-5">
        <button
          className="absolute right-3 top-3 text-gray-500 hover:text-gray-700"
          aria-label={t('permissions.close')}
          onClick={onClose || onCancel}
        >
          <X className="w-5 h-5" />
        </button>
        <h3 className="text-lg font-semibold mb-2">{title || defaultTitle}</h3>
        <p className="text-sm text-gray-700 mb-3">
          {permission === 'microphone'
            ? t('permissions.microphone.description')
            : t('permissions.location.description')}
        </p>
        <div className="bg-gray-50 rounded-lg p-3 mb-3">
          <p className="text-sm font-medium text-gray-800 mb-1">
            {permission === 'microphone' 
              ? t('permissions.microphone.howToAllow')
              : t('permissions.location.howToAllow')}
          </p>
          <ul className="list-disc pl-5 space-y-1">
            {tips.map((t, i) => (
              <li key={i} className="text-sm text-gray-700">{t}</li>
            ))}
          </ul>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 hover:bg-gray-300"
            onClick={onCancel}
          >
            {t('permissions.cancel')}
          </button>
          <button
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            onClick={onApprove}
          >
            {t('permissions.approveContinue')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PermissionDialog;


