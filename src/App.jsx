import { useState, useEffect } from 'react';
import { Loader2, ChevronDown, Wallet, Layers, LogOut, User } from 'lucide-react';
import { Navigation } from './components/Navigation';
import { Gallery } from './components/Gallery';
import { LanguageSelector } from './components/LanguageSelector';
import { SearchPage } from './pages/SearchPage';
import { AuthPage } from './pages/AuthPage';
import { TargetCollectionsPage } from './pages/TargetCollectionsPage';
import { TargetCollectionDetailPage } from './pages/TargetCollectionDetailPage';
import { useCollection } from './hooks/useCollection';
import { useAuth } from './hooks/useAuth';
import { useTargetCollections } from './hooks/useTargetCollections';
import { useTranslation } from './contexts/LanguageContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function App() {
  const { t } = useTranslation();
  const [currentPage, setCurrentPage] = useState('collection');
  const [selectedTargetCollectionId, setSelectedTargetCollectionId] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  
  const {
    user,
    isLoading: authLoading,
    error: authError,
    isAuthenticated,
    login,
    register,
    logout,
    getUserProfile,
  } = useAuth();

  // Fetch user profile when authenticated
  useEffect(() => {
    let isMounted = true;
    
    const fetchProfile = async () => {
      if (isAuthenticated && user) {
        const profile = await getUserProfile();
        if (isMounted) {
          setUserProfile(profile);
        }
      } else if (isMounted) {
        setUserProfile(null);
      }
    };
    
    fetchProfile();
    
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user, getUserProfile]);

  const userId = user?.id || null;

  const {
    collection,
    isLoading: collectionLoading,
    addCard,
    removeCard,
    updateQuantity,
    updatePrice,
    getTotalValue,
    getTotalCards,
  } = useCollection(userId);

  const {
    targetCollections,
    isLoading: targetCollectionsLoading,
    createTargetCollection,
    deleteTargetCollection,
    addCardsToTargetCollection,
    removeCardFromTargetCollection,
    getTargetCollectionStats,
    getTargetCollectionWithOwnership,
  } = useTargetCollections(userId, collection);

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative">
            <Loader2 className="w-16 h-16 mx-auto text-primary spinner" />
            <div className="absolute inset-0 blur-xl bg-primary/20 rounded-full animate-pulse" />
          </div>
          <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
        </div>
      </div>
    );
  }

  // Auth screen (login/register)
  if (!isAuthenticated) {
    return (
      <AuthPage
        onLogin={login}
        onRegister={register}
        isLoading={authLoading}
        error={authError}
      />
    );
  }

  // Collection loading state
  if (collectionLoading || targetCollectionsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative">
            <Loader2 className="w-16 h-16 mx-auto text-primary spinner" />
            <div className="absolute inset-0 blur-xl bg-primary/20 rounded-full animate-pulse" />
          </div>
          <p className="text-muted-foreground animate-pulse">{t('loadingCollection')}</p>
        </div>
      </div>
    );
  }

  // Handle navigation to target collection detail
  const handleViewTargetCollection = (collectionId) => {
    setSelectedTargetCollectionId(collectionId);
    setCurrentPage('targetDetail');
  };

  // Handle back from target collection detail
  const handleBackFromTargetDetail = () => {
    setSelectedTargetCollectionId(null);
    setCurrentPage('targets');
  };

  // Handle logout
  const handleLogout = async () => {
    await logout();
    setCurrentPage('collection');
    setSelectedTargetCollectionId(null);
  };

  // Display name with fallback
  const displayName = userProfile?.display_name || user?.email?.split('@')[0] || 'User';

  return (
    <TooltipProvider>
      <div className="min-h-screen">
        {/* Decorative Background Elements */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-900/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-0 w-64 h-64 bg-blue-900/30 rounded-full blur-3xl" />
        </div>

        {/* Main Content */}
        <div className="relative z-0">
          {/* Header */}
          <header className="py-4 px-4 sm:px-6 lg:px-8 border-b border-border/50 bg-background/50 backdrop-blur-md sticky top-0 z-40">
            <div className="max-w-7xl mx-auto">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Logo & Title */}
                <div className="flex items-center gap-6">
                  <h1 
                    className="text-3xl sm:text-4xl font-bold text-gradient-gold cursor-pointer transition-transform hover:scale-105"
                    onClick={() => setCurrentPage('collection')}
                  >
                    YugiVault
                  </h1>
                  
                  {/* Navigation */}
                  <Navigation 
                    currentPage={currentPage} 
                    onNavigate={setCurrentPage} 
                  />
                </div>

                {/* Profile Info, Language & Logout */}
                <div className="flex items-center gap-3">
                  {/* Global Stats */}
                  <div className="hidden sm:flex items-center gap-2">
                    <Badge variant="outline" className="px-3 py-1.5 gap-2">
                      <Layers className="w-4 h-4 text-primary" />
                      <span className="text-muted-foreground">{t('cards')}:</span>
                      <span className="text-primary font-bold">{getTotalCards()}</span>
                    </Badge>
                    <Badge variant="outline" className="px-3 py-1.5 gap-2">
                      <Wallet className="w-4 h-4 text-green-500" />
                      <span className="text-muted-foreground">{t('value')}:</span>
                      <span className="text-green-500 font-bold">{getTotalValue().toFixed(2)}€</span>
                    </Badge>
                  </div>

                  <Separator orientation="vertical" className="h-8 hidden sm:block" />

                  {/* Language Selector */}
                  <LanguageSelector />

                  {/* User Menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className="flex items-center gap-3 px-3 py-2 h-auto hover:bg-accent"
                      >
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-lg bg-gradient-to-br from-primary/80 to-primary border border-primary/50">
                          <User className="w-5 h-5 text-primary-foreground" />
                        </div>
                        <div className="text-left hidden sm:block">
                          <p className="text-foreground font-medium">{displayName}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-32">
                            {user?.email}
                          </p>
                        </div>
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <div className="px-2 py-1.5">
                        <p className="font-medium">{displayName}</p>
                        <p className="text-xs text-muted-foreground">{user?.email}</p>
                      </div>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={handleLogout}
                        className="text-destructive focus:text-destructive cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        {t('logout')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Mobile Stats */}
              <div className="flex sm:hidden justify-center gap-2 mt-4">
                <Badge variant="outline" className="px-3 py-1.5 gap-2">
                  <Layers className="w-4 h-4 text-primary" />
                  <span className="text-primary font-bold">{getTotalCards()}</span>
                </Badge>
                <Badge variant="outline" className="px-3 py-1.5 gap-2">
                  <Wallet className="w-4 h-4 text-green-500" />
                  <span className="text-green-500 font-bold">{getTotalValue().toFixed(2)}€</span>
                </Badge>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {currentPage === 'collection' && (
              <div className="isolate">
                <Gallery
                  collection={collection}
                  onUpdateQuantity={updateQuantity}
                  onUpdatePrice={updatePrice}
                  onRemove={removeCard}
                  totalValue={getTotalValue()}
                />
              </div>
            )}

            {currentPage === 'search' && (
              <SearchPage onAddCard={addCard} />
            )}

            {currentPage === 'targets' && (
              <TargetCollectionsPage
                targetCollections={targetCollections}
                onCreateTargetCollection={createTargetCollection}
                onDeleteTargetCollection={deleteTargetCollection}
                getTargetCollectionStats={getTargetCollectionStats}
                onViewCollection={handleViewTargetCollection}
              />
            )}

            {currentPage === 'targetDetail' && selectedTargetCollectionId && (
              <TargetCollectionDetailPage
                collection={getTargetCollectionWithOwnership(selectedTargetCollectionId)}
                stats={getTargetCollectionStats(selectedTargetCollectionId)}
                onAddCards={addCardsToTargetCollection}
                onRemoveCard={removeCardFromTargetCollection}
                onBack={handleBackFromTargetDetail}
              />
            )}
          </main>

          {/* Footer */}
          <footer className="py-8 border-t border-border/50">
            <p className="text-center text-muted-foreground text-sm">
              {t('footer')}
            </p>
          </footer>
        </div>
      </div>
    </TooltipProvider>
  );
}

export default App;
