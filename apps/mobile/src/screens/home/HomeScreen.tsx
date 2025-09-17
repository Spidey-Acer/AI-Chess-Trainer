import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';

import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useChessEngine } from '../../contexts/ChessEngineContext';
import { LoadingScreen } from '../../components/LoadingScreen';
import { ChessBoard } from '../../components/ChessBoard';

const { width: screenWidth } = Dimensions.get('window');

interface DashboardCard {
  title: string;
  value: string;
  icon: string;
  color: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

interface QuickAction {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  onPress: () => void;
}

interface RecentGame {
  id: string;
  opponent: string;
  result: 'win' | 'loss' | 'draw';
  rating: number;
  date: string;
  moves: number;
}

export function HomeScreen({ navigation }: { navigation: any }) {
  const { user, refreshUser } = useAuth();
  const { colors, theme } = useTheme();
  const { createGame } = useChessEngine();

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dailyPuzzle, setDailyPuzzle] = useState<any>(null);
  const [recentGames, setRecentGames] = useState<RecentGame[]>([]);

  useEffect(() => {
    loadHomeData();
  }, []);

  const loadHomeData = async () => {
    try {
      setIsLoading(true);

      // Load daily puzzle
      // const puzzle = await PuzzleService.getDailyPuzzle();
      // setDailyPuzzle(puzzle);

      // Load recent games
      // const games = await GameService.getRecentGames(5);
      // setRecentGames(games);

      // Mock data for now
      setDailyPuzzle({
        id: 'daily-123',
        fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 4',
        difficulty: 'intermediate',
        theme: 'pin',
      });

      setRecentGames([
        {
          id: '1',
          opponent: 'Player123',
          result: 'win',
          rating: 1250,
          date: '2024-01-15',
          moves: 42,
        },
        {
          id: '2',
          opponent: 'ChessMaster',
          result: 'loss',
          rating: 1380,
          date: '2024-01-14',
          moves: 35,
        },
        {
          id: '3',
          opponent: 'Rookie2024',
          result: 'draw',
          rating: 1200,
          date: '2024-01-13',
          moves: 67,
        },
      ]);

    } catch (error) {
      console.error('Failed to load home data:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadHomeData();
    refreshUser();
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  const dashboardCards: DashboardCard[] = [
    {
      title: 'Current Rating',
      value: user?.rating.toString() || '1200',
      icon: 'trending-up',
      color: colors.primary,
      trend: { value: 25, isPositive: true },
    },
    {
      title: 'Games Played',
      value: user?.stats.gamesPlayed.toString() || '0',
      icon: 'chess-pawn',
      color: colors.secondary,
    },
    {
      title: 'Win Rate',
      value: user?.stats.gamesPlayed > 0
        ? `${Math.round((user.stats.wins / user.stats.gamesPlayed) * 100)}%`
        : '0%',
      icon: 'trophy',
      color: colors.success,
      trend: { value: 5, isPositive: true },
    },
    {
      title: 'Study Streak',
      value: `${user?.stats.streak || 0} days`,
      icon: 'fire',
      color: colors.warning,
    },
  ];

  const quickActions: QuickAction[] = [
    {
      title: 'Quick Game',
      subtitle: 'Play vs AI',
      icon: 'play',
      color: colors.primary,
      onPress: async () => {
        try {
          await createGame({
            mode: 'play',
            opponent: { type: 'ai', level: 5, name: 'ChessMind AI' },
            timeControl: { initial: 600, increment: 5 },
          });
          navigation.navigate('Game');
        } catch (error) {
          console.error('Failed to create game:', error);
        }
      },
    },
    {
      title: 'Daily Puzzle',
      subtitle: 'Solve today\'s challenge',
      icon: 'puzzle',
      color: colors.secondary,
      onPress: () => navigation.navigate('Puzzle', { puzzleId: dailyPuzzle?.id }),
    },
    {
      title: 'Training',
      subtitle: 'Improve your skills',
      icon: 'school',
      color: colors.info,
      onPress: () => navigation.navigate('Training'),
    },
    {
      title: 'Analysis',
      subtitle: 'Review your games',
      icon: 'chart-line',
      color: colors.warning,
      onPress: () => navigation.navigate('Analysis'),
    },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.surface }]}>
          <View>
            <Text style={[styles.greeting, { color: colors.onSurfaceVariant }]}>
              Good {getGreeting()},
            </Text>
            <Text style={[styles.userName, { color: colors.onSurface }]}>
              {user?.firstName || 'Player'}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.profileButton, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('Profile')}
          >
            <Text style={[styles.profileInitial, { color: colors.onPrimary }]}>
              {user?.firstName?.[0] || 'P'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Dashboard Cards */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
            Your Progress
          </Text>

          <View style={styles.cardGrid}>
            {dashboardCards.map((card, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.dashboardCard, { backgroundColor: colors.surface }]}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <Icon name={card.icon} size={24} color={card.color} />
                  {card.trend && (
                    <View style={styles.trendContainer}>
                      <Icon
                        name={card.trend.isPositive ? 'trending-up' : 'trending-down'}
                        size={16}
                        color={card.trend.isPositive ? colors.success : colors.error}
                      />
                      <Text
                        style={[
                          styles.trendValue,
                          { color: card.trend.isPositive ? colors.success : colors.error },
                        ]}
                      >
                        {card.trend.value}
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={[styles.cardValue, { color: colors.onSurface }]}>
                  {card.value}
                </Text>
                <Text style={[styles.cardTitle, { color: colors.onSurfaceVariant }]}>
                  {card.title}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Daily Puzzle Preview */}
        {dailyPuzzle && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
              Daily Puzzle
            </Text>

            <TouchableOpacity
              style={[styles.puzzleCard, { backgroundColor: colors.surface }]}
              onPress={() => navigation.navigate('Puzzle', { puzzleId: dailyPuzzle.id })}
            >
              <View style={styles.puzzlePreview}>
                <ChessBoard
                  interactive={false}
                  showCoordinates={false}
                  size={120}
                />
              </View>

              <View style={styles.puzzleInfo}>
                <Text style={[styles.puzzleTitle, { color: colors.onSurface }]}>
                  Today's Challenge
                </Text>
                <Text style={[styles.puzzleDetails, { color: colors.onSurfaceVariant }]}>
                  {dailyPuzzle.theme} • {dailyPuzzle.difficulty}
                </Text>

                <View style={styles.puzzleAction}>
                  <LinearGradient
                    colors={[colors.primary, colors.primaryVariant]}
                    style={styles.puzzleButton}
                  >
                    <Text style={[styles.puzzleButtonText, { color: colors.onPrimary }]}>
                      Solve Now
                    </Text>
                    <Icon name="arrow-right" size={16} color={colors.onPrimary} />
                  </LinearGradient>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
            Quick Actions
          </Text>

          <View style={styles.actionGrid}>
            {quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.actionCard, { backgroundColor: colors.surface }]}
                onPress={action.onPress}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIcon, { backgroundColor: `${action.color}20` }]}>
                  <Icon name={action.icon} size={28} color={action.color} />
                </View>

                <Text style={[styles.actionTitle, { color: colors.onSurface }]}>
                  {action.title}
                </Text>
                <Text style={[styles.actionSubtitle, { color: colors.onSurfaceVariant }]}>
                  {action.subtitle}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Recent Games */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
              Recent Games
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Games')}>
              <Text style={[styles.sectionAction, { color: colors.primary }]}>
                View All
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.gamesList}>
            {recentGames.map((game) => (
              <TouchableOpacity
                key={game.id}
                style={[styles.gameCard, { backgroundColor: colors.surface }]}
                onPress={() => navigation.navigate('Game', { gameId: game.id })}
              >
                <View style={styles.gameInfo}>
                  <Text style={[styles.gameOpponent, { color: colors.onSurface }]}>
                    vs {game.opponent}
                  </Text>
                  <Text style={[styles.gameDetails, { color: colors.onSurfaceVariant }]}>
                    {game.moves} moves • {game.date}
                  </Text>
                </View>

                <View style={styles.gameResult}>
                  <View
                    style={[
                      styles.resultBadge,
                      {
                        backgroundColor:
                          game.result === 'win'
                            ? colors.success
                            : game.result === 'loss'
                            ? colors.error
                            : colors.warning,
                      },
                    ]}
                  >
                    <Text style={[styles.resultText, { color: colors.onPrimary }]}>
                      {game.result.toUpperCase()}
                    </Text>
                  </View>

                  <Text style={[styles.gameRating, { color: colors.onSurfaceVariant }]}>
                    {game.rating}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
    marginBottom: 8,
  },
  greeting: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  userName: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginTop: 4,
  },
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'Inter-SemiBold',
  },
  sectionAction: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  dashboardCard: {
    width: (screenWidth - 48) / 2,
    marginHorizontal: 8,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendValue: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    marginLeft: 2,
  },
  cardValue: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  puzzleCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  puzzlePreview: {
    width: 120,
    height: 120,
    marginRight: 16,
  },
  puzzleInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  puzzleTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  puzzleDetails: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textTransform: 'capitalize',
  },
  puzzleAction: {
    alignItems: 'flex-start',
  },
  puzzleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  puzzleButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    marginRight: 8,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  actionCard: {
    width: (screenWidth - 48) / 2,
    marginHorizontal: 8,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
  gamesList: {
    gap: 8,
  },
  gameCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  gameInfo: {
    flex: 1,
  },
  gameOpponent: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    marginBottom: 4,
  },
  gameDetails: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  gameResult: {
    alignItems: 'flex-end',
  },
  resultBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 4,
  },
  resultText: {
    fontSize: 12,
    fontFamily: 'Inter-Bold',
  },
  gameRating: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
});