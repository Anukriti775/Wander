import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Signup from "./pages/Auth/Signup";
import Home from "./pages/Feed/Home";
import Login from "./pages/Auth/Login";
import ForgotPassword from "./pages/Auth/ForgotPassword";
import ResetPassword from "./pages/Auth/ResetPassword";
import Layout from "./components/layout/Layout";
import Profile from "./pages/Profile/Profile";
import FolderView from "./pages/Folder/FolderView";
import CollabFolder from "./pages/Folder/CollabFolder";
import JournalDetail from "./pages/Journal/JournalDetail";
import CreateJournal from "./pages/Journal/CreateJournal";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/" element={<Layout><Home /></Layout>} />
        <Route path="/profile/:username" element={<Layout><Profile /></Layout>} />
        <Route path="/folders/:id" element={<Layout><FolderView /></Layout>} />
        <Route path="/collaborations" element={<Layout><CollabFolder /></Layout>} />
        <Route path="/journals/:id" element={<Layout><JournalDetail /></Layout>} />
        <Route path="/folders/:folderId/new-journal" element={<Layout><CreateJournal /></Layout>} />
        <Route path="/journals/:id/edit" element={<Layout><CreateJournal /></Layout>} />
        <Route path="*" element={<Navigate to="/signup" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
