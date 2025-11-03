import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore, Firestore, collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc,
  query, orderBy, getDoc, Timestamp, setDoc, where
} from 'firebase/firestore';
import {
  getAuth, Auth, onAuthStateChanged, User,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut
} from 'firebase/auth';

// --- FINAL CORRECTED CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyAB7a27viccthGE5Yn1-KYcBIcxjDQhKBg",
  authDomain: "lims-test-2.firebaseapp.com",
  projectId: "lims-test-2",
  storageBucket: "lims-test-2.firebasestorage.app",
  messagingSenderId: "411453485761",
  appId: "1:411453485761:web:fb40172938d490cb67da40",
  measurementId: "G-ZJ92X2ME64"
};

export interface UserProfile {
    uid: string;
    email: string;
    role: 'Owner' | 'Manager' | 'Analyst';
    companyId: string;
    companyName: string;
}

interface FirebaseContextType {
  db: Firestore;
  auth: Auth;
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signUpAndCreateCompany: (email: string, pass: string, companyName: string) => Promise<void>;
  logIn: (email: string, pass: string) => Promise<any>;
  logOut: () => Promise<void>;
  inviteUser: (email: string, role: 'Manager' | 'Analyst') => Promise<void>;
  fetchCompanyUsers: (companyId: string, setUsers: React.Dispatch<React.SetStateAction<UserProfile[]>>) => () => void;
  toDDMMYYYY: (timestamp: any) => string;
  getTimestampMillis: (timestamp: any) => number;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<Firestore | null>(null);
  const [auth, setAuth] = useState<Auth | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const firebaseApp = initializeApp(firebaseConfig);
    const firestoreDb = getFirestore(firebaseApp);
    const firebaseAuth = getAuth(firebaseApp);
    setDb(firestoreDb);
    setAuth(firebaseAuth);

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const userDocRef = doc(firestoreDb, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          setUserProfile(userDocSnap.data() as UserProfile);
        } else {
            setUserProfile(null);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);
  
  const signUpAndCreateCompany = async (email: string, pass: string, companyName: string) => {
    if (!auth || !db) throw new Error("Firebase not initialized.");
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    const user = userCredential.user;
    let companyId: string;
    let finalCompanyName: string;
    let userRole: 'Owner' | 'Analyst' | 'Manager';
    const inviteDocRef = doc(db, 'invites', email.toLowerCase());
    const inviteSnap = await getDoc(inviteDocRef);
    if (inviteSnap.exists()) {
      const inviteData = inviteSnap.data();
      companyId = inviteData.companyId;
      finalCompanyName = inviteData.companyName;
      userRole = inviteData.role;
      await deleteDoc(inviteDocRef);
    } else {
      const newCompanyRef = await addDoc(collection(db, 'companies'), {
        name: companyName,
        createdAt: Timestamp.now()
      });
      companyId = newCompanyRef.id;
      finalCompanyName = companyName;
      userRole = 'Owner';
    }
    const userProfileData: UserProfile = {
      uid: user.uid,
      email: user.email!,
      role: userRole,
      companyId: companyId,
      companyName: finalCompanyName,
    };
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, userProfileData);
    setUserProfile(userProfileData);
  };

  const inviteUser = async (email: string, role: 'Manager' | 'Analyst') => {
      if (!db || !userProfile) throw new Error("Not logged in or database not available.");
      const inviteDocRef = doc(db, 'invites', email.toLowerCase());
      await setDoc(inviteDocRef, {
          companyId: userProfile.companyId,
          companyName: userProfile.companyName,
          role: role,
          invitedBy: currentUser?.email
      });
  };

  const fetchCompanyUsers = (companyId: string, setUsers: React.Dispatch<React.SetStateAction<UserProfile[]>>) => {
      if (!db) throw new Error("DB not initialized");
      const q = query(collection(db, "users"), where("companyId", "==", companyId));
      return onSnapshot(q, (querySnapshot) => {
          const usersList = querySnapshot.docs.map(doc => doc.data() as UserProfile);
          setUsers(usersList);
      });
  };

  const logIn = (email: string, pass: string) => signInWithEmailAndPassword(auth!, email, pass);
  const logOut = () => {
      setUserProfile(null);
      return signOut(auth!);
  };
  
  const toDDMMYYYY = (timestamp: any): string => {
    if (!timestamp) return 'N/A';
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
  };

  const getTimestampMillis = (timestamp: any): number => {
    if (!timestamp) return 0;
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
    return date.getTime();
  };

  const value = {
    db: db!, auth: auth!, currentUser, userProfile, loading,
    signUpAndCreateCompany, logIn, logOut, inviteUser, fetchCompanyUsers,
    toDDMMYYYY, getTimestampMillis
  };

  return React.createElement(FirebaseContext.Provider, { value: value as FirebaseContextType }, !loading && children);
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) throw new Error('useFirebase must be used within a FirebaseProvider');
  return context;
};

const getCompanyDataCollection = (db: Firestore, companyId: string, collectionName: string) => {
  return collection(db, 'companies', companyId, collectionName);
};

export const fetchCollection = <T extends { id: string }>(
  db: Firestore, companyId: string, collectionName: string, setData: React.Dispatch<React.SetStateAction<T[]>>, orderByField?: string
) => {
  const collRef = getCompanyDataCollection(db, companyId, collectionName);
  const q = query(collRef, orderBy(orderByField || 'createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const dataList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as T));
    setData(dataList);
  }, (error) => {
    console.error(`Error fetching ${collectionName}:`, error);
  });
};

export const addDocument = (db: Firestore, companyId: string, collectionName: string, data: object) => {
  return addDoc(getCompanyDataCollection(db, companyId, collectionName), { ...data, createdAt: Timestamp.now() });
};

export const updateDocument = (db: Firestore, companyId: string, collectionName: string, docId: string, data: object) => {
  const docRef = doc(db, 'companies', companyId, collectionName, docId);
  return updateDoc(docRef, data);
};

export const deleteDocument = (db: Firestore, companyId: string, collectionName: string, docId: string) => {
  const docRef = doc(db, 'companies', companyId, collectionName, docId);
  return deleteDoc(docRef);
};

export const getDocument = async <T>(db: Firestore, companyId: string, collectionName: string, docId: string): Promise<(T & { id: string }) | null> => {
    const docRef = doc(db, 'companies', companyId, collectionName, docId);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { ...docSnap.data(), id: docSnap.id } as (T & { id: string }) : null;
};

export const fetchChemicalBatches = (
  db: Firestore,
  companyId: string,
  setData: React.Dispatch<React.SetStateAction<any[]>>,
  orderByField?: string
) => {
  const userCollRef = getCompanyDataCollection(db, companyId, 'chemicalBatches');
  const q = orderByField ? query(userCollRef, orderBy(orderByField)) : query(userCollRef);

  return onSnapshot(q, (snapshot) => {
    const dataList = snapshot.docs.map(doc => ({ ...doc.data(), fb_id: doc.id }));
    setData(dataList);
  }, (error) => {
    console.error("Error fetching chemical batches:", error);
  });
};