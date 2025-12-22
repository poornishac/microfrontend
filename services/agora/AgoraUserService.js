/**
 * AgoraUserService - Manages user state with batched updates
 * Handles user list, metadata updates, role management
 */

export class AgoraUserService {
  constructor(dispatch) {
    this.dispatch = dispatch;
    this.users = [];
    this.updateQueue = [];
    this.batchTimer = null;
    this.BATCH_DELAY = 150; // ms
  }

  /**
   * Debounce utility for batching updates
   */
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Batched update to Redux
   */
  batchUpdateUsers = this.debounce((users) => {
    this.users = users;
    if (this.dispatch && typeof this.dispatch === 'function') {
      // If dispatch is a function, use it directly
      this.dispatch({ type: 'agoraDiscussion/updateUserList', payload: users });
    } else if (this.dispatch && typeof this.dispatch === 'object') {
      // If dispatch is an object with action creators
      this.dispatch.updateUserList(users);
    }
  }, this.BATCH_DELAY);

  /**
   * Add user to list
   */
  addUser(user) {
    const exists = this.users.find(u => String(u.uid) === String(user.uid));
    if (exists) {
      return this.updateUser(user.uid, user);
    }
    this.users = [...this.users, user];
    this.batchUpdateUsers(this.users);
    return user;
  }

  /**
   * Update user by UID
   */
  updateUser(uid, updates) {
    const exists = this.users.find(u => String(u.uid) === String(uid));
    if (!exists) {
      return null;
    }

    this.users = this.users.map(u => {
      if (String(u.uid) === String(uid)) {
        return {
          ...u,
          ...updates,
          role: updates.role || u.role,
          raisedHand: typeof updates.raisedHand !== 'undefined' ? updates.raisedHand : u.raisedHand,
        };
      }
      return u;
    });
    this.batchUpdateUsers(this.users);
    return this.users.find(u => String(u.uid) === String(uid));
  }

  /**
   * Remove user from list
   */
  removeUser(uid) {
    this.users = this.users.filter(u => String(u.uid) !== String(uid));
    this.batchUpdateUsers(this.users);
  }

  /**
   * Get user by UID
   */
  getUser(uid) {
    return this.users.find(u => String(u.uid) === String(uid));
  }

  /**
   * Get all users
   */
  getAllUsers() {
    return [...this.users];
  }

  /**
   * Update multiple users at once
   */
  updateMultipleUsers(updates) {
    updates.forEach(({ uid, ...userUpdates }) => {
      this.updateUser(uid, userUpdates);
    });
  }

  /**
   * Clear all users
   */
  clear() {
    this.users = [];
    this.batchUpdateUsers(this.users);
  }

  /**
   * Get users by role
   */
  getUsersByRole(role) {
    return this.users.filter(u => u.role === role);
  }

  /**
   * Sync current state immediately (without batching)
   */
  syncToRedux() {
    if (this.dispatch) {
      if (typeof this.dispatch === 'function') {
        this.dispatch({ type: 'agoraDiscussion/updateUserList', payload: this.users });
      } else if (typeof this.dispatch === 'object' && this.dispatch.updateUserList) {
        this.dispatch.updateUserList(this.users);
      }
    }
  }

  /**
   * Get local users array (for refs)
   */
  getUsersRef() {
    return this.users;
  }
}

export default AgoraUserService;
