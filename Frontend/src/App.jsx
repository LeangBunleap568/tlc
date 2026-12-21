import logo from './assets/images/logo.png';
import useApp from './hooks/useApp';
import AdminDashboard, {
  ContentEditorModal,
  OrderDetailModal,
  TelegramDispatchModal,
} from './components/admin/AdminDashboard';

import ProductMediaEditor, { ReelFormModal } from './components/admin/ProductMediaEditor';
import SimpleImageCropper from './components/admin/SimpleImageCropper';
import AdminIntro from './components/admin/AdminIntro';
import { UserDetailModal } from './components/admin/UserManagement';
import SignInModal from './components/auth/SignInModal';
import CheckoutModal from './components/checkout/CheckoutModal';
import ConfirmModal from './components/common/ConfirmModal';
import Footer, { PolicyModal } from './components/common/Footer';
import Navbar from './components/common/Navbar';
import RightStickyControls, { SocialRail } from './components/button/RightStickyControls';
import StyleReelsSection from './components/home/StyleReelsSection';
import ShopGrid from './components/home/ShopGrid';
import ReelModal from './components/modals/ReelModal';
import HeroSplit from './components/home/HeroSplit';
import SewingRail from './components/home/SewingRail';
import ProductDetailModal from './components/modals/ProductDetailModal';
import ReviewModal from './components/modals/ReviewModal';
import { NotificationsPanel } from './components/profile/MyOrders';
import UserProfile, { AccountPage, EditProfilePage } from './components/profile/UserProfile';

export default function App() {
  const app = useApp();

  return (
    <div
      className={`tlc ${app.uiCls}`}
      lang={app.rootLang}
      data-theme={app.theme}
      style={{ minHeight: '100vh', background: '#F7F6F6' }}
    >
      <div className={`storeroot ${app.storeCls}`}>
        <SocialRail />
        <Navbar />

        {app.pageShop && (
          <div>
            <HeroSplit />
            <StyleReelsSection />
            <ShopGrid />
            <SewingRail />
          </div>
        )}

        <AccountPage />
        <UserProfile />
        <EditProfilePage />
        <Footer />
      </div>
      <AdminDashboard />
      <AdminIntro />
      <ProductDetailModal />
      <CheckoutModal />
      <SignInModal />
      <ReelModal />
      {/* Reviews are out of scope for the MVP: demo mode only */}
      {!app.apiMode && <ReviewModal />}
      <PolicyModal />
      <NotificationsPanel />
      <OrderDetailModal />
      <ProductMediaEditor />
      <ReelFormModal />
      <TelegramDispatchModal />
      <ContentEditorModal />
      <UserDetailModal />
      <RightStickyControls />
      <SimpleImageCropper />
      <ConfirmModal />
      {app.booting && (
        <div className="bootscreen" role="status" aria-label={app.ad.x.cr.loading}>
          <div className="bootin">
            <img src={logo} alt="" />
            <span className="bootname">The Little Closet</span>
            <span className="bootbar">
              <span />
            </span>
          </div>
        </div>
      )}

      <div className="scrollprog" aria-hidden="true">
        <span />
      </div>
      <button className="totop" aria-label={app.ui.wayTop} title={app.ui.wayTop} onClick={app.goTopSec}>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 19V5M6 11l6-6 6 6" />
        </svg>
      </button>{' '}
      {app.hasToast && (
        <div className={`toast ${app.toastTone}`} role="status">
          <span className="toasttxt">{app.toast}</span>
          {app.hasToastAct && (
            <button className="toastact" onClick={app.toastGo}>
              {app.ui.viewCartShort}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
