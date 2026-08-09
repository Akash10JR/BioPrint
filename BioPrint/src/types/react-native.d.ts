import "react-native";

declare module "react-native" {
  interface TextInputProps {
    dataSet?: {
      testid?: string;
      [key: string]: any;
    };
  }
  interface TouchableOpacityProps {
    dataSet?: {
      testid?: string;
      [key: string]: any;
    };
  }
  interface ViewProps {
    dataSet?: {
      testid?: string;
      [key: string]: any;
    };
  }
  interface TextProps {
    dataSet?: {
      testid?: string;
      [key: string]: any;
    };
  }
}
