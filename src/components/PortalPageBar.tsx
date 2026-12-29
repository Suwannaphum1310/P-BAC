import { MessageCircleMore } from 'lucide-react';
import BackToTop from './BackToTop';
import Header from './Header';
import MessengerButton from './MessengerButton';
import './PortalPageBar.css';

export default function PortalPageBar({ withChat = false }: { withChat?: boolean }) {
  return (
    <div className="portal-page-bar">
      <Header />
      <div className="portal-actions">
        <BackToTop />
        {withChat && (
          <div className="portal-chat">
            <MessengerButton />
            <MessageCircleMore aria-hidden="true" size={22} className="pointer-events-none absolute z-50 text-white md:hidden" />
          </div>
        )}
      </div>
    </div>
  );
}