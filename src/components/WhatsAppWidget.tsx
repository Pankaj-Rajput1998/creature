import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function WhatsAppWidget() {
  const { settings } = useStore();
  const message = encodeURIComponent(
    `Hello ${settings.companyName}, I would like assistance regarding office furniture / bulk storage pricing.`
  );

  return (
    <a
      href={`https://wa.me/${settings.whatsappNumber}?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-20 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg transition-all hover:scale-105 hover:bg-emerald-700 sm:bottom-6"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp Enquiry</span>
    </a>
  );
}
