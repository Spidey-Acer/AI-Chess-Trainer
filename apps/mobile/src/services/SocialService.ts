import { DatabaseService } from '@chessmind/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatar?: string;
  rating: number;
  title?: string;
  country?: string;
  isOnline: boolean;
  lastActive: string;
  stats: {
    gamesPlayed: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number;
  };
  preferences: {
    allowFriendRequests: boolean;
    showOnlineStatus: boolean;
    allowGameInvites: boolean;
    allowMessages: boolean;
  };
  badges: UserBadge[];
}

export interface UserBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlockedAt: string;
}

export interface Friend {
  id: string;
  profile: UserProfile;
  friendshipDate: string;
  status: 'pending' | 'accepted' | 'blocked';
  mutualFriends: number;
  lastInteraction?: string;
}

export interface GameInvite {
  id: string;
  from: UserProfile;
  to: UserProfile;
  gameSettings: {
    timeControl: { initial: number; increment: number };
    rated: boolean;
    color: 'white' | 'black' | 'random';
  };
  message?: string;
  createdAt: string;
  expiresAt: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
}

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId?: string;
  channelId?: string;
  content: string;
  type: 'text' | 'game_result' | 'move_analysis' | 'system';
  timestamp: string;
  edited?: boolean;
  editedAt?: string;
  reactions: MessageReaction[];
  replyTo?: string;
}

export interface MessageReaction {
  userId: string;
  emoji: string;
  timestamp: string;
}

export interface Community {
  id: string;
  name: string;
  description: string;
  avatar?: string;
  memberCount: number;
  isPublic: boolean;
  tags: string[];
  createdBy: string;
  createdAt: string;
  rules: string[];
  moderators: string[];
}

export interface Tournament {
  id: string;
  name: string;
  description: string;
  organizer: UserProfile;
  format: 'swiss' | 'knockout' | 'round_robin';
  timeControl: { initial: number; increment: number };
  maxParticipants: number;
  currentParticipants: number;
  entryFee?: number;
  prizePool?: number;
  startDate: string;
  endDate?: string;
  status: 'upcoming' | 'registration' | 'active' | 'completed' | 'cancelled';
  isRated: boolean;
  minRating?: number;
  maxRating?: number;
  participants: TournamentParticipant[];
}

export interface TournamentParticipant {
  userId: string;
  profile: UserProfile;
  joinedAt: string;
  seed: number;
  currentRound: number;
  score: number;
  performance: number;
}

export class SocialService {
  private static instance: SocialService | null = null;
  private currentUserId: string | null = null;
  private friends: Friend[] = [];
  private onlineUsers: Set<string> = new Set();
  private messageCallbacks: ((message: ChatMessage) => void)[] = [];
  private friendRequestCallbacks: ((request: Friend) => void)[] = [];
  private gameInviteCallbacks: ((invite: GameInvite) => void)[] = [];

  private constructor() {
    this.initializeNotifications();
    this.loadCachedData();
  }

  static getInstance(): SocialService {
    if (!SocialService.instance) {
      SocialService.instance = new SocialService();
    }
    return SocialService.instance;
  }

  private async initializeNotifications() {
    // Configure notification categories for social features
    await Notifications.setNotificationCategoryAsync('social', [
      {
        identifier: 'accept_friend',
        buttonTitle: 'Accept',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'decline_friend',
        buttonTitle: 'Decline',
        options: { opensAppToForeground: false },
      },
    ]);

    await Notifications.setNotificationCategoryAsync('game_invite', [
      {
        identifier: 'accept_game',
        buttonTitle: 'Accept',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'decline_game',
        buttonTitle: 'Decline',
        options: { opensAppToForeground: false },
      },
    ]);
  }

  private async loadCachedData() {
    try {
      const cachedFriends = await AsyncStorage.getItem('@social/friends');
      if (cachedFriends) {
        this.friends = JSON.parse(cachedFriends);
      }
    } catch (error) {
      console.error('Failed to load cached social data:', error);
    }
  }

  // User profile management
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const profile = await DatabaseService.query('users', { id: userId });
      return profile[0] || null;
    } catch (error) {
      console.error('Failed to get user profile:', error);
      return null;
    }
  }

  async updateUserProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const updatedProfile = await DatabaseService.update('users', this.currentUserId!, updates);
      return updatedProfile;
    } catch (error) {
      console.error('Failed to update user profile:', error);
      throw error;
    }
  }

  async searchUsers(query: string, filters?: {
    minRating?: number;
    maxRating?: number;
    country?: string;
    isOnline?: boolean;
  }): Promise<UserProfile[]> {
    try {
      const searchParams = {
        search: query,
        ...filters,
      };

      const results = await DatabaseService.query('users', searchParams);
      return results.slice(0, 20); // Limit results
    } catch (error) {
      console.error('Failed to search users:', error);
      return [];
    }
  }

  // Friend management
  async getFriends(): Promise<Friend[]> {
    try {
      if (!this.currentUserId) return [];

      const friends = await DatabaseService.query('friendships', {
        userId: this.currentUserId,
        status: 'accepted',
      });

      this.friends = friends;
      await AsyncStorage.setItem('@social/friends', JSON.stringify(friends));

      return friends;
    } catch (error) {
      console.error('Failed to get friends:', error);
      return [];
    }
  }

  async sendFriendRequest(userId: string, message?: string): Promise<void> {
    try {
      const friendRequest = {
        fromUserId: this.currentUserId!,
        toUserId: userId,
        message,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      await DatabaseService.create('friendships', friendRequest);

      // Send push notification
      const targetUser = await this.getUserProfile(userId);
      if (targetUser?.preferences.allowFriendRequests) {
        await this.sendNotification(userId, {
          title: 'New Friend Request',
          body: `${await this.getCurrentUserProfile()?.displayName} wants to be your friend`,
          categoryIdentifier: 'social',
          data: { type: 'friend_request', friendRequestId: friendRequest.id },
        });
      }
    } catch (error) {
      console.error('Failed to send friend request:', error);
      throw error;
    }
  }

  async acceptFriendRequest(requestId: string): Promise<void> {
    try {
      await DatabaseService.update('friendships', requestId, {
        status: 'accepted',
        acceptedAt: new Date().toISOString(),
      });

      // Refresh friends list
      await this.getFriends();
    } catch (error) {
      console.error('Failed to accept friend request:', error);
      throw error;
    }
  }

  async declineFriendRequest(requestId: string): Promise<void> {
    try {
      await DatabaseService.update('friendships', requestId, {
        status: 'declined',
        declinedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to decline friend request:', error);
      throw error;
    }
  }

  async removeFriend(friendId: string): Promise<void> {
    try {
      await DatabaseService.delete('friendships', friendId);
      this.friends = this.friends.filter(f => f.id !== friendId);
      await AsyncStorage.setItem('@social/friends', JSON.stringify(this.friends));
    } catch (error) {
      console.error('Failed to remove friend:', error);
      throw error;
    }
  }

  // Game invitations
  async sendGameInvite(
    userId: string,
    gameSettings: GameInvite['gameSettings'],
    message?: string
  ): Promise<void> {
    try {
      const invite: Omit<GameInvite, 'id' | 'from' | 'to'> = {
        fromUserId: this.currentUserId!,
        toUserId: userId,
        gameSettings,
        message,
        status: 'pending',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 minutes
      };

      const gameInvite = await DatabaseService.create('game_invites', invite);

      // Send push notification
      const targetUser = await this.getUserProfile(userId);
      if (targetUser?.preferences.allowGameInvites) {
        await this.sendNotification(userId, {
          title: 'Game Invitation',
          body: `${await this.getCurrentUserProfile()?.displayName} invited you to play`,
          categoryIdentifier: 'game_invite',
          data: { type: 'game_invite', gameInviteId: gameInvite.id },
        });
      }

      // Trigger callback
      this.gameInviteCallbacks.forEach(callback => callback(gameInvite));
    } catch (error) {
      console.error('Failed to send game invite:', error);
      throw error;
    }
  }

  async acceptGameInvite(inviteId: string): Promise<string> {
    try {
      const invite = await DatabaseService.update('game_invites', inviteId, {
        status: 'accepted',
        acceptedAt: new Date().toISOString(),
      });

      // Create game
      const gameId = await this.createGameFromInvite(invite);
      return gameId;
    } catch (error) {
      console.error('Failed to accept game invite:', error);
      throw error;
    }
  }

  async declineGameInvite(inviteId: string): Promise<void> {
    try {
      await DatabaseService.update('game_invites', inviteId, {
        status: 'declined',
        declinedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to decline game invite:', error);
      throw error;
    }
  }

  private async createGameFromInvite(invite: GameInvite): Promise<string> {
    // This would integrate with the game engine to create a new game
    // Return the game ID
    return 'game_' + Date.now();
  }

  // Messaging
  async sendMessage(
    receiverId: string,
    content: string,
    replyTo?: string
  ): Promise<ChatMessage> {
    try {
      const message: Omit<ChatMessage, 'id'> = {
        senderId: this.currentUserId!,
        receiverId,
        content,
        type: 'text',
        timestamp: new Date().toISOString(),
        reactions: [],
        replyTo,
      };

      const savedMessage = await DatabaseService.create('messages', message);

      // Send push notification if user allows messages
      const targetUser = await this.getUserProfile(receiverId);
      if (targetUser?.preferences.allowMessages) {
        await this.sendNotification(receiverId, {
          title: `Message from ${await this.getCurrentUserProfile()?.displayName}`,
          body: content.length > 50 ? content.substring(0, 47) + '...' : content,
          data: { type: 'message', messageId: savedMessage.id },
        });
      }

      // Trigger callback
      this.messageCallbacks.forEach(callback => callback(savedMessage));

      return savedMessage;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  async getMessages(
    userId: string,
    limit = 50,
    before?: string
  ): Promise<ChatMessage[]> {
    try {
      const messages = await DatabaseService.query('messages', {
        $or: [
          { senderId: this.currentUserId, receiverId: userId },
          { senderId: userId, receiverId: this.currentUserId },
        ],
        ...(before && { timestamp: { $lt: before } }),
        $limit: limit,
        $sort: { timestamp: -1 },
      });

      return messages.reverse(); // Return in chronological order
    } catch (error) {
      console.error('Failed to get messages:', error);
      return [];
    }
  }

  async addMessageReaction(messageId: string, emoji: string): Promise<void> {
    try {
      const message = await DatabaseService.get('messages', messageId);
      if (!message) return;

      const existingReaction = message.reactions.find(
        (r: MessageReaction) => r.userId === this.currentUserId && r.emoji === emoji
      );

      if (existingReaction) {
        // Remove reaction
        message.reactions = message.reactions.filter(
          (r: MessageReaction) => !(r.userId === this.currentUserId && r.emoji === emoji)
        );
      } else {
        // Add reaction
        message.reactions.push({
          userId: this.currentUserId!,
          emoji,
          timestamp: new Date().toISOString(),
        });
      }

      await DatabaseService.update('messages', messageId, {
        reactions: message.reactions,
      });
    } catch (error) {
      console.error('Failed to add message reaction:', error);
      throw error;
    }
  }

  // Communities
  async getCommunities(): Promise<Community[]> {
    try {
      const communities = await DatabaseService.query('communities', {
        $or: [
          { isPublic: true },
          { members: { $in: [this.currentUserId] } },
        ],
      });

      return communities;
    } catch (error) {
      console.error('Failed to get communities:', error);
      return [];
    }
  }

  async joinCommunity(communityId: string): Promise<void> {
    try {
      await DatabaseService.create('community_members', {
        communityId,
        userId: this.currentUserId!,
        joinedAt: new Date().toISOString(),
        role: 'member',
      });
    } catch (error) {
      console.error('Failed to join community:', error);
      throw error;
    }
  }

  async leaveCommunity(communityId: string): Promise<void> {
    try {
      await DatabaseService.delete('community_members', {
        communityId,
        userId: this.currentUserId!,
      });
    } catch (error) {
      console.error('Failed to leave community:', error);
      throw error;
    }
  }

  // Tournaments
  async getTournaments(filters?: {
    status?: Tournament['status'];
    format?: Tournament['format'];
    upcoming?: boolean;
  }): Promise<Tournament[]> {
    try {
      const tournaments = await DatabaseService.query('tournaments', {
        ...filters,
        $sort: { startDate: 1 },
      });

      return tournaments;
    } catch (error) {
      console.error('Failed to get tournaments:', error);
      return [];
    }
  }

  async joinTournament(tournamentId: string): Promise<void> {
    try {
      await DatabaseService.create('tournament_participants', {
        tournamentId,
        userId: this.currentUserId!,
        joinedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to join tournament:', error);
      throw error;
    }
  }

  // Online presence
  async updateOnlineStatus(isOnline: boolean): Promise<void> {
    try {
      await DatabaseService.update('users', this.currentUserId!, {
        isOnline,
        lastActive: new Date().toISOString(),
      });

      if (isOnline) {
        this.onlineUsers.add(this.currentUserId!);
      } else {
        this.onlineUsers.delete(this.currentUserId!);
      }
    } catch (error) {
      console.error('Failed to update online status:', error);
    }
  }

  async getOnlineFriends(): Promise<Friend[]> {
    return this.friends.filter(friend =>
      this.onlineUsers.has(friend.profile.id) || friend.profile.isOnline
    );
  }

  // Notifications
  private async sendNotification(
    userId: string,
    notification: {
      title: string;
      body: string;
      categoryIdentifier?: string;
      data?: any;
    }
  ): Promise<void> {
    try {
      // In a real implementation, this would use a push notification service
      // For now, we'll just log the notification
      console.log('Sending notification to user:', userId, notification);
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  }

  // Utility methods
  private async getCurrentUserProfile(): Promise<UserProfile | null> {
    if (!this.currentUserId) return null;
    return await this.getUserProfile(this.currentUserId);
  }

  setCurrentUser(userId: string) {
    this.currentUserId = userId;
  }

  // Event callbacks
  onMessage(callback: (message: ChatMessage) => void) {
    this.messageCallbacks.push(callback);
  }

  onFriendRequest(callback: (request: Friend) => void) {
    this.friendRequestCallbacks.push(callback);
  }

  onGameInvite(callback: (invite: GameInvite) => void) {
    this.gameInviteCallbacks.push(callback);
  }

  // Cleanup
  destroy() {
    this.messageCallbacks = [];
    this.friendRequestCallbacks = [];
    this.gameInviteCallbacks = [];
    SocialService.instance = null;
  }
}