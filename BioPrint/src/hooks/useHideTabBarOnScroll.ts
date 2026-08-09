import { useRef } from "react";

export default function useHideTabBarOnScroll(
  navigation: any,
  theme: any
) {
  const lastOffset = useRef(0);

  const showTabBar = () => {
    navigation.setOptions({
      tabBarStyle: {
        position: "absolute",
        bottom: 24,
        left: 55,
        right: 55,
        height: 66,
        borderRadius: 34,
        backgroundColor: theme.card,
        borderTopWidth: 0,
        elevation: 20,
        paddingTop: 7,
        paddingBottom: 8,
      },
    });
  };

  const hideTabBar = () => {
    navigation.setOptions({
      tabBarStyle: {
        display: "none",
      },
    });
  };

  const handleScroll = (event: any) => {
    const currentOffset =
      event.nativeEvent.contentOffset.y;

    if (currentOffset > lastOffset.current + 10) {
      hideTabBar();
    }

    if (currentOffset < lastOffset.current - 10) {
      showTabBar();
    }

    lastOffset.current = currentOffset;
  };

  return handleScroll;
}