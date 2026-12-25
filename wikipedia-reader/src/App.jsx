import { useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AppProvider } from "./context/AppContext";
import Header from "./components/Header";
import MobileBottomNav from "./components/MobileBottomNav";
import SearchModal from "./components/SearchModal";
import Drawer from "./components/Drawer";
import HomeFeed from "./components/HomeFeed";
import ArticleView from "./components/ArticleView";

function AnimatedRoutes() {
  const location = useLocation();
  const navType = useNavigationType();
  const prevKey = useRef(location.key);
  const direction = navType === "POP" ? -1 : 1;
  prevKey.current = location.key;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, x: 24 * direction }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -18 * direction }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomeFeed />} />
          <Route path="/article/:title" element={<ArticleView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/app">
      <AppProvider>
        <Header />
        <main>
          <AnimatedRoutes />
        </main>
        <MobileBottomNav />
        <SearchModal />
        <Drawer />
      </AppProvider>
    </BrowserRouter>
  );
}
