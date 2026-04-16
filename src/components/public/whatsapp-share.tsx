'use client';

import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface WhatsAppShareProps {
  wardName: string;
  url: string;
  className?: string;
}

export function WhatsAppShare({ wardName, url, className }: WhatsAppShareProps) {
  function handleShare() {
    const message = `Join our community register for ${wardName}. Click here: ${url}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  }

  return (
    <Button
      onClick={handleShare}
      className={`bg-[#25D366] text-white hover:bg-[#1da851] ${className ?? ''}`}
    >
      <MessageCircle className="mr-2 h-5 w-5" />
      Share on WhatsApp
    </Button>
  );
}
