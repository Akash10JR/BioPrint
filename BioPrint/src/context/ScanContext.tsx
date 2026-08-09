import React, {
  createContext,
  useEffect,
  useState,
} from "react";

import AsyncStorage
from "@react-native-async-storage/async-storage";

export const ScanContext =
  createContext<any>(null);

export default function ScanProvider({
  children,
}: any) {

  const [history, setHistory] =
    useState<any[]>([]);

  useEffect(() => {

    loadHistory();

  }, []);

  const loadHistory = async () => {

    try {

      const data =
        await AsyncStorage.getItem(
          "scanHistory"
        );

      if (data) {

        setHistory(
          JSON.parse(data)
        );
      }

    } catch (error) {

      console.log(error);
    }
  };

  const addScan = async (
    result: any
  ) => {

    try {

      const updatedHistory = [
        result,
        ...history,
      ];

      setHistory(updatedHistory);

      await AsyncStorage.setItem(
        "scanHistory",
        JSON.stringify(updatedHistory)
      );

    } catch (error) {

      console.log(error);
    }
  };

  const clearHistory =
    async () => {

      try {

        await AsyncStorage.removeItem(
          "scanHistory"
        );

        setHistory([]);

      } catch (error) {

        console.log(error);
      }
    };

  return (

    <ScanContext.Provider
      value={{
        history,
        addScan,
        clearHistory,
      }}
    >

      {children}

    </ScanContext.Provider>

  );
}