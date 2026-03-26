import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  Keyboard,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions
} from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";

// Get initial window dimensions
const { width, height } = Dimensions.get('window');

// Responsive sizing utility functions
const scale = (size) => (width / 375) * size;
const verticalScale = (size) => (height / 812) * size;
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;

// Month boxes component
const MonthBoxes = React.memo(({ monthProgress }) => {
  const { width: screenWidth } = useWindowDimensions();

  const renderMonthBoxes = useCallback(() => {
    const totalDaysInMonth = monthProgress.totalDays;
    let rows = [];
    let boxesPerRow = screenWidth > 400 ? 20 : 15;

    const containerPadding = moderateScale(40);
    const gap = moderateScale(3);
    const availableWidth = screenWidth - containerPadding;
    const totalGapWidth = (boxesPerRow - 1) * gap;

    const boxSize = Math.min(
      (availableWidth - totalGapWidth) / boxesPerRow,
      moderateScale(16)
    );

    for (let i = 1; i <= totalDaysInMonth; i += boxesPerRow) {
      const rowBoxes = [];

      for (let j = 0; j < boxesPerRow; j++) {
        const index = i + j;

        if (index <= totalDaysInMonth) {
          rowBoxes.push(
            <View
              key={index}
              style={[
                styles.responsiveTinyBox,
                {
                  width: boxSize,
                  height: boxSize,
                  marginRight: j < boxesPerRow - 1 ? gap : 0,
                  marginBottom: gap,
                  borderRadius: moderateScale(4),
                },
                index <= monthProgress.passedDays &&
                  styles.filledMonthBox,
              ]}
            />
          );
        }
      }

      rows.push(
        <View key={`month-row-${i}`} style={styles.row}>
          {rowBoxes}
        </View>
      );
    }

    return rows;
  }, [monthProgress, screenWidth]);

  return <View style={styles.boxesContainer}>{renderMonthBoxes()}</View>;
});

// Year boxes component
const YearBoxes = React.memo(({ livedYears }) => {
  const { width: screenWidth } = useWindowDimensions();
  
  const renderYearBoxes = useCallback(() => {
    const totalYears = 100;
    let rows = [];
    let boxesPerRow = screenWidth > 400 ? 20 : 15;
    
    const containerPadding = moderateScale(40);
    const gap = moderateScale(3);
    const availableWidth = screenWidth - containerPadding;
    const totalGapWidth = (boxesPerRow - 1) * gap;
    const boxSize = Math.min(
      (availableWidth - totalGapWidth) / boxesPerRow,
      moderateScale(16)
    );

    for (let i = 0; i < totalYears; i += boxesPerRow) {
      const rowBoxes = [];
      for (let j = 0; j < boxesPerRow; j++) {
        const index = i + j;
        if (index < totalYears) {
          rowBoxes.push(
            <View
              key={index}
              style={[
                styles.responsiveBox,
                {
                  width: boxSize,
                  height: boxSize,
                  marginRight: j < boxesPerRow - 1 ? gap : 0,
                  marginBottom: gap,
                  borderRadius: moderateScale(4),
                },
                livedYears !== null && index < livedYears && styles.filledYearBox,
              ]}
            />
          );
        }
      }
      rows.push(
        <View key={`year-row-${i}`} style={styles.row}>
          {rowBoxes}
        </View>
      );
    }
    return rows;
  }, [livedYears, screenWidth]);

  return <View style={styles.boxesContainer}>{renderYearBoxes()}</View>;
});

// Day boxes component
const DayBoxes = React.memo(({ passedDays }) => {
  const { width: screenWidth } = useWindowDimensions();

  const renderDayBoxes = useCallback(() => {
    const totalDays = 365;
    let rows = [];
    let boxesPerRow = screenWidth > 400 ? 20 : 15;

    const containerPadding = moderateScale(40);
    const gap = moderateScale(3);
    const availableWidth = screenWidth - containerPadding;
    const totalGapWidth = (boxesPerRow - 1) * gap;

    const boxSize = Math.min(
      (availableWidth - totalGapWidth) / boxesPerRow,
      moderateScale(16)
    );

    for (let i = 1; i <= totalDays; i += boxesPerRow) {
      const rowBoxes = [];

      for (let j = 0; j < boxesPerRow; j++) {
        const index = i + j;

        if (index <= totalDays) {
          rowBoxes.push(
            <View
              key={index}
              style={[
                styles.responsiveTinyBox,
                {
                  width: boxSize,
                  height: boxSize,
                  marginRight: j < boxesPerRow - 1 ? gap : 0,
                  marginBottom: gap,
                  borderRadius: moderateScale(4),
                },
                index <= passedDays && styles.filledDayBox,
              ]}
            />
          );
        }
      }

      rows.push(
        <View key={`day-row-${i}`} style={styles.row}>
          {rowBoxes}
        </View>
      );
    }

    return rows;
  }, [passedDays, screenWidth]);

  return <View style={styles.boxesContainer}>{renderDayBoxes()}</View>;
});

const LifeGridScreen = () => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState('year');
  const [dob, setDob] = useState("");
  const [livedYears, setLivedYears] = useState(null);
  const [showGrid, setShowGrid] = useState(false);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const today = new Date();

  const isTablet = screenWidth >= 768;

  useEffect(() => {
    const loadSavedDate = async () => {
      try {
        const storedDate = await AsyncStorage.getItem("dateofbirth");
        if (storedDate) {
          const parsedDate = new Date(storedDate);
          setSelectedDate(parsedDate);
          calculateLifeFromDate(parsedDate);
        }
      } catch (error) {
        console.error("Error loading date of birth:", error);
      }
    };
    
    loadSavedDate();
  }, []);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const monthProgress = useMemo(() => {
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
    const totalDaysInMonth = lastDayOfMonth.getDate();
    const currentDay = today.getDate();

    return {
      monthName: monthNames[currentMonth],
      year: currentYear,
      totalDays: totalDaysInMonth,
      passedDays: currentDay,
      remainingDays: totalDaysInMonth - currentDay,
      progress: (currentDay / totalDaysInMonth) * 100
    };
  }, []);

  const passedDays = useMemo(() => {
    const startOfYear = new Date(today.getFullYear(), 0, 1);
    return Math.floor((today - startOfYear) / (1000 * 60 * 60 * 24)) + 1;
  }, []);

  const showDatePicker = () => {
    Keyboard.dismiss();
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = (date) => {
    setSelectedDate(date);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    setDob(formattedDate);
    hideDatePicker();
  };

  const calculateLifeFromDate = (birthDate) => {
    if (!birthDate) return;
    
    const todayDate = new Date();
    let years = todayDate.getFullYear() - birthDate.getFullYear();
    
    const birthdayThisYear = new Date(
      todayDate.getFullYear(),
      birthDate.getMonth(),
      birthDate.getDate()
    );
    
    if (todayDate < birthdayThisYear) {
      years--;
    }
    
    years = Math.max(0, years);
    setLivedYears(years);
    setShowGrid(true);
  };

  const calculateLife = useCallback(async () => {
    Keyboard.dismiss();

    if (!selectedDate) {
      Alert.alert("Error", "Please select your birth date first");
      return;
    }

    try {
      await AsyncStorage.setItem(
        "dateofbirth",
        selectedDate.toISOString()
      );
      calculateLifeFromDate(selectedDate);
    } catch (error) {
      console.error("Error saving date:", error);
      Alert.alert("Error", "Failed to save date");
    }
  }, [selectedDate]);

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    Keyboard.dismiss();
  }, []);

  const formatDisplayDate = (date) => {
    if (!date) return "Select your birth date";
    const options = {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    return date.toLocaleDateString('en-US', options);
  };

  // Month Progress Tab
  const MonthProgressTab = () => (
    <View style={styles.tabContent}>
      <ScrollView
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
        bounces={true}
      >
        <View style={[styles.welcomeSection, { padding: moderateScale(20) }]}>
          <Text style={[styles.welcomeTitle, { fontSize: moderateScale(22) }]}>
            📆 Month Progress
          </Text>
          <Text style={[styles.welcomeSubtitle, { fontSize: moderateScale(14) }]}>
            {monthProgress.monthName} {monthProgress.year}
          </Text>
        </View>

        <View style={[styles.statsCard, { 
          marginHorizontal: moderateScale(20),
          padding: moderateScale(20),
          borderRadius: moderateScale(16)
        }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { fontSize: moderateScale(12) }]}>Days Passed</Text>
            <Text style={[styles.statValue, { fontSize: moderateScale(32), color: '#8B5CF6' }]}>
              {monthProgress.passedDays}
            </Text>
          </View>
          <View style={[styles.statDivider, { marginHorizontal: moderateScale(16) }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { fontSize: moderateScale(12) }]}>Days Remaining</Text>
            <Text style={[styles.statValue, { fontSize: moderateScale(32), color: '#EC4899' }]}>
              {monthProgress.remainingDays}
            </Text>
          </View>
        </View>

        <View style={[styles.progressContainer, { marginHorizontal: moderateScale(20) }]}>
          <View style={[styles.progressBarContainer, { height: verticalScale(8) }]}>
            <View
              style={[
                styles.progressBar,
                { 
                  width: `${monthProgress.progress}%`, 
                  backgroundColor: '#8B5CF6',
                  borderRadius: moderateScale(4)
                }
              ]}
            />
          </View>
          <Text style={[styles.progressText, { fontSize: moderateScale(14) }]}>
            {Math.round(monthProgress.progress)}% of {monthProgress.monthName} completed
          </Text>
        </View>

        <View style={[styles.gridSection, { marginHorizontal: moderateScale(20) }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { fontSize: moderateScale(16) }]}>Daily Breakdown</Text>
            <Text style={[styles.sectionSubtitle, { fontSize: moderateScale(12) }]}>Each dot = 1 day</Text>
          </View>
          <View style={[styles.gridContainer, { 
            padding: moderateScale(16),
            borderRadius: moderateScale(12)
          }]}>
            <MonthBoxes monthProgress={monthProgress} />
          </View>
        </View>

        <View style={[styles.insightCard, { 
          marginHorizontal: moderateScale(20),
          marginBottom: verticalScale(20),
          padding: moderateScale(16),
          borderRadius: moderateScale(12),
          borderLeftWidth: moderateScale(4),
          borderLeftColor: '#8B5CF6'
        }]}>
          <Text style={[styles.insightIcon, { fontSize: moderateScale(24), marginRight: moderateScale(12) }]}>💜</Text>
          <View style={styles.insightContent}>
            <Text style={[styles.insightTitle, { fontSize: moderateScale(14) }]}>Month Insight</Text>
            <Text style={[styles.insightText, { fontSize: moderateScale(12), lineHeight: moderateScale(18) }]}>
              {monthProgress.monthName} has {monthProgress.totalDays} days.
              You've completed {Math.round(monthProgress.progress)}% of this month.
              {monthProgress.remainingDays > 0
                ? ` ${monthProgress.remainingDays} days remaining!`
                : " Last day of the month!"}
            </Text>
          </View>
        </View>

        <View style={[styles.weekDaysCard, { 
          marginHorizontal: moderateScale(20),
          marginBottom: verticalScale(20),
          padding: moderateScale(16),
          borderRadius: moderateScale(12)
        }]}>
          <Text style={[styles.weekDaysTitle, { fontSize: moderateScale(14) }]}>📊 Week-wise Progress</Text>
          <View style={[styles.weekDaysGrid, { 
            padding: moderateScale(12),
            borderRadius: moderateScale(8)
          }]}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
              <View key={index} style={styles.weekDayItem}>
                <Text style={[styles.weekDayText, { fontSize: moderateScale(12) }]}>{day}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );

  // Year Progress Tab
  const YearProgressTab = () => (
    <View style={styles.tabContent}>
      <ScrollView
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
        bounces={true}
      >
        <View style={[styles.welcomeSection, { padding: moderateScale(20) }]}>
          <Text style={[styles.welcomeTitle, { fontSize: moderateScale(22) }]}>📅 Year Progress</Text>
          <Text style={[styles.welcomeSubtitle, { fontSize: moderateScale(14) }]}>
            {today.getFullYear()} - Track your daily progress
          </Text>
        </View>

        <View style={[styles.statsCard, { 
          marginHorizontal: moderateScale(20),
          padding: moderateScale(20),
          borderRadius: moderateScale(16)
        }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { fontSize: moderateScale(12) }]}>Days Passed</Text>
            <Text style={[styles.statValue, { fontSize: moderateScale(32), color: '#38BDF8' }]}>{passedDays}</Text>
          </View>
          <View style={[styles.statDivider, { marginHorizontal: moderateScale(16) }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { fontSize: moderateScale(12) }]}>Days Remaining</Text>
            <Text style={[styles.statValue, { fontSize: moderateScale(32), color: '#F59E0B' }]}>{365 - passedDays}</Text>
          </View>
        </View>

        <View style={[styles.progressContainer, { marginHorizontal: moderateScale(20) }]}>
          <View style={[styles.progressBarContainer, { height: verticalScale(8) }]}>
            <View
              style={[
                styles.progressBar,
                { 
                  width: `${(passedDays / 365) * 100}%`,
                  borderRadius: moderateScale(4)
                }
              ]}
            />
          </View>
          <Text style={[styles.progressText, { fontSize: moderateScale(14) }]}>
            {Math.round((passedDays / 365) * 100)}% of {today.getFullYear()} completed
          </Text>
        </View>

        <View style={[styles.gridSection, { marginHorizontal: moderateScale(20) }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { fontSize: moderateScale(16) }]}>Daily Breakdown</Text>
            <Text style={[styles.sectionSubtitle, { fontSize: moderateScale(12) }]}>Each dot = 1 day</Text>
          </View>
          <View style={[styles.gridContainer, { 
            padding: moderateScale(16),
            borderRadius: moderateScale(12)
          }]}>
            <DayBoxes passedDays={passedDays} />
          </View>
        </View>

        <View style={[styles.insightCard, { 
          marginHorizontal: moderateScale(20),
          marginBottom: verticalScale(20),
          padding: moderateScale(16),
          borderRadius: moderateScale(12),
          borderLeftWidth: moderateScale(4),
          borderLeftColor: '#38BDF8'
        }]}>
          <Text style={[styles.insightIcon, { fontSize: moderateScale(24), marginRight: moderateScale(12) }]}>💡</Text>
          <View style={styles.insightContent}>
            <Text style={[styles.insightTitle, { fontSize: moderateScale(14) }]}>Year Insight</Text>
            <Text style={[styles.insightText, { fontSize: moderateScale(12), lineHeight: moderateScale(18) }]}>
              You've completed {Math.round((passedDays / 365) * 100)}% of {today.getFullYear()}.
              {365 - passedDays > 0
                ? ` ${365 - passedDays} days remaining in the year!`
                : " Happy New Year's Eve!"}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );

  // Life Grid Tab
  const LifeGridTab = () => (
    <View style={styles.tabContent}>
      <ScrollView
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
        bounces={true}
      >
        <View style={[styles.welcomeSection, { padding: moderateScale(20) }]}>
          <Text style={[styles.welcomeTitle, { fontSize: moderateScale(22) }]}>🌱 Life Timeline</Text>
          <Text style={[styles.welcomeSubtitle, { fontSize: moderateScale(14) }]}>
            Visualize your journey through 100 years
          </Text>
        </View>

        <View style={[styles.inputCard, { 
          marginHorizontal: moderateScale(20),
          padding: moderateScale(20),
          borderRadius: moderateScale(16)
        }]}>
          <Text style={[styles.inputLabel, { fontSize: moderateScale(14) }]}>Select your birth date</Text>

          <TouchableOpacity
            style={[styles.datePickerButton, { 
              padding: moderateScale(16),
              borderRadius: moderateScale(12),
              marginBottom: moderateScale(16)
            }]}
            onPress={showDatePicker}
            activeOpacity={0.7}
          >
            <Text style={[styles.datePickerButtonText, { fontSize: moderateScale(16) }]}>
              {formatDisplayDate(selectedDate)}
            </Text>
            <Text style={[styles.calendarIcon, { fontSize: moderateScale(20) }]}>📅</Text>
          </TouchableOpacity>

          <DateTimePickerModal
            isVisible={isDatePickerVisible}
            mode="date"
            onConfirm={handleConfirm}
            onCancel={hideDatePicker}
            maximumDate={new Date()}
            minimumDate={new Date(1900, 0, 1)}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            themeVariant="dark"
            textColor="#FFFFFF"
          />

          <TouchableOpacity
            style={[
              styles.calculateButton,
              { 
                paddingVertical: verticalScale(14),
                borderRadius: moderateScale(12)
              },
              !selectedDate && styles.calculateButtonDisabled
            ]}
            onPress={calculateLife}
            activeOpacity={0.8}
            disabled={!selectedDate}
          >
            <Text style={[styles.calculateButtonText, { fontSize: moderateScale(14) }]}>
              Calculate My Journey
            </Text>
          </TouchableOpacity>
        </View>

        {showGrid && livedYears !== null && (
          <>
            <View style={[styles.lifeStatsCard, { 
              marginHorizontal: moderateScale(20),
              padding: moderateScale(20),
              borderRadius: moderateScale(16)
            }]}>
              <View style={styles.lifeStatItem}>
                <Text style={[styles.lifeStatLabel, { fontSize: moderateScale(12) }]}>Years Lived</Text>
                <Text style={[styles.lifeStatValue, { fontSize: moderateScale(32), color: '#22C55E' }]}>
                  {livedYears}
                </Text>
              </View>
              <View style={[styles.lifeStatDivider, { marginHorizontal: moderateScale(16) }]} />
              <View style={styles.lifeStatItem}>
                <Text style={[styles.lifeStatLabel, { fontSize: moderateScale(12) }]}>Years Left</Text>
                <Text style={[styles.lifeStatValue, { fontSize: moderateScale(32), color: '#EF4444' }]}>
                  {100 - livedYears}
                </Text>
              </View>
            </View>

            <View style={[styles.lifeProgressContainer, { marginHorizontal: moderateScale(20) }]}>
              <View style={[styles.lifeProgressBarContainer, { height: verticalScale(8) }]}>
                <View
                  style={[
                    styles.lifeProgressBar,
                    { 
                      width: `${livedYears}%`,
                      borderRadius: moderateScale(4)
                    }
                  ]}
                />
              </View>
              <Text style={[styles.lifeProgressText, { fontSize: moderateScale(14) }]}>
                {livedYears}% of your journey completed
              </Text>
            </View>

            <View style={[styles.gridSection, { marginHorizontal: moderateScale(20) }]}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { fontSize: moderateScale(16) }]}>Your 100 Year Grid</Text>
                <Text style={[styles.sectionSubtitle, { fontSize: moderateScale(12) }]}>
                  Each box = 1 year
                </Text>
              </View>
              <View style={[styles.lifeGridContainer, { 
                padding: moderateScale(16),
                borderRadius: moderateScale(12)
              }]}>
                <YearBoxes livedYears={livedYears} />
              </View>
            </View>

            <View style={[styles.milestoneCard, { 
              marginHorizontal: moderateScale(20),
              marginBottom: verticalScale(20),
              padding: moderateScale(16),
              borderRadius: moderateScale(12)
            }]}>
              <Text style={[styles.milestoneTitle, { fontSize: moderateScale(14) }]}>🎯 Next Milestone</Text>
              <Text style={[styles.milestoneText, { fontSize: moderateScale(16) }]}>
                {livedYears < 100
                  ? `${100 - livedYears} years to go until 100!`
                  : "Congratulations on reaching 100!"}
              </Text>
            </View>
          </>
        )}

        {!showGrid && (
          <View style={[styles.emptyState, { 
            padding: verticalScale(40),
            marginHorizontal: moderateScale(20)
          }]}>
            <Text style={[styles.emptyStateIcon, { fontSize: moderateScale(48) }]}>📅</Text>
            <Text style={[styles.emptyStateTitle, { fontSize: moderateScale(18) }]}>No Data Yet</Text>
            <Text style={[styles.emptyStateText, { fontSize: moderateScale(14), lineHeight: moderateScale(20) }]}>
              Select your birth date above to visualize your life journey
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0F1E" />

      <View style={[styles.header, { 
        paddingHorizontal: moderateScale(20),
        paddingVertical: verticalScale(16),
        paddingTop: verticalScale(25)
      }]}>
        <Text style={[styles.headerTitle, { fontSize: moderateScale(24) }]}>TimeLens</Text>
        <Text style={[styles.headerSubtitle, { fontSize: moderateScale(12) }]}>Visualize your time</Text>
      </View>

      <View style={[styles.tabBar, { 
        paddingHorizontal: moderateScale(12),
        paddingVertical: verticalScale(12)
      }]}>
        <TouchableOpacity
          style={[
            styles.tab, 
            { 
              paddingVertical: verticalScale(10),
              paddingHorizontal: moderateScale(12),
              borderRadius: moderateScale(20),
              marginHorizontal: moderateScale(4)
            },
            activeTab === 'year' && styles.activeTab
          ]}
          onPress={() => handleTabChange('year')}
        >
          <Text style={[
            styles.tabText, 
            { fontSize: moderateScale(13) },
            activeTab === 'year' && styles.activeTabText
          ]}>
            📅 Year
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab, 
            { 
              paddingVertical: verticalScale(10),
              paddingHorizontal: moderateScale(12),
              borderRadius: moderateScale(20),
              marginHorizontal: moderateScale(4)
            },
            activeTab === 'month' && styles.activeTab
          ]}
          onPress={() => handleTabChange('month')}
        >
          <Text style={[
            styles.tabText, 
            { fontSize: moderateScale(13) },
            activeTab === 'month' && styles.activeTabText
          ]}>
            📆 Month
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab, 
            { 
              paddingVertical: verticalScale(10),
              paddingHorizontal: moderateScale(12),
              borderRadius: moderateScale(20),
              marginHorizontal: moderateScale(4)
            },
            activeTab === 'life' && styles.activeTab
          ]}
          onPress={() => handleTabChange('life')}
        >
          <Text style={[
            styles.tabText, 
            { fontSize: moderateScale(13) },
            activeTab === 'life' && styles.activeTabText
          ]}>
            🌱 Life
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'year' ? <YearProgressTab /> : activeTab === 'month' ? <MonthProgressTab /> : <LifeGridTab />}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0A0F1E",
  },
  header: {
    backgroundColor: "#0F172A",
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B", 
  },
  headerTitle: {
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#64748B",
    marginTop: 2,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#0F172A",
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  tab: {
    flex: 1,
    backgroundColor: "#1E293B",
    alignItems: "center",
  },
  activeTab: {
    backgroundColor: "#38BDF8",
  },
  tabText: {
    fontWeight: "600",
    color: "#94A3B8",
  },
  activeTabText: {
    color: "#0F172A",
  },
  tabContent: {
    flex: 1,
    backgroundColor: "#0A0F1E",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: verticalScale(30),
  },
  welcomeSection: {
    paddingBottom: moderateScale(12),
  },
  welcomeTitle: {
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  welcomeSubtitle: {
    color: "#64748B",
  },
  statsCard: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    marginBottom: verticalScale(20),
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statLabel: {
    color: "#94A3B8",
    marginBottom: 4,
  },
  statValue: {
    fontWeight: "bold",
  },
  statDivider: {
    width: 1,
    backgroundColor: "#334155",
  },
  progressContainer: {
    marginBottom: verticalScale(24),
  },
  progressBarContainer: {
    backgroundColor: "#1E293B",
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#38BDF8",
  },
  progressText: {
    color: "#94A3B8",
    textAlign: "right",
  },
  gridSection: {
    marginBottom: verticalScale(20),
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: moderateScale(12),
  },
  sectionTitle: {
    fontWeight: "600",
    color: "#FFFFFF",
  },
  sectionSubtitle: {
    color: "#64748B",
  },
  gridContainer: {
    backgroundColor: "#1E293B",
    alignItems: "center",
  },
  boxesContainer: {
    width: '100%',
    alignItems: 'center',
  },
  insightCard: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
  },
  insightIcon: {
    marginRight: moderateScale(12),
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  insightText: {
    color: "#94A3B8",
  },
  inputCard: {
    backgroundColor: "#1E293B",
    marginBottom: verticalScale(20),
  },
  inputLabel: {
    color: "#94A3B8",
    marginBottom: moderateScale(12),
  },
  datePickerButton: {
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  datePickerButtonText: {
    color: "#FFFFFF",
    flex: 1,
  },
  calendarIcon: {
    marginLeft: moderateScale(10),
  },
  calculateButton: {
    backgroundColor: "#38BDF8",
    alignItems: "center",
  },
  calculateButtonDisabled: {
    backgroundColor: "#475569",
    opacity: 0.5,
  },
  calculateButtonText: {
    color: "#0F172A",
    fontWeight: "700",
  },
  lifeStatsCard: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    marginBottom: verticalScale(20),
  },
  lifeStatItem: {
    flex: 1,
    alignItems: "center",
  },
  lifeStatLabel: {
    color: "#94A3B8",
    marginBottom: 4,
  },
  lifeStatValue: {
    fontWeight: "bold",
  },
  lifeStatDivider: {
    width: 1,
    backgroundColor: "#334155",
  },
  lifeProgressContainer: {
    marginBottom: verticalScale(24),
  },
  lifeProgressBarContainer: {
    backgroundColor: "#1E293B",
    overflow: "hidden",
    marginBottom: 8,
  },
  lifeProgressBar: {
    height: "100%",
    backgroundColor: "#22C55E",
  },
  lifeProgressText: {
    color: "#94A3B8",
    textAlign: "right",
  },
  lifeGridContainer: {
    backgroundColor: "#1E293B",
    alignItems: "center",
    width: '100%',
  },
  milestoneCard: {
    backgroundColor: "#1E293B",
    alignItems: "center",
  },
  milestoneTitle: {
    color: "#94A3B8",
    marginBottom: 4,
  },
  milestoneText: {
    fontWeight: "600",
    color: "#38BDF8",
    textAlign: "center",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1E293B",
    borderRadius: moderateScale(16),
  },
  emptyStateIcon: {
    marginBottom: moderateScale(16),
  },
  emptyStateTitle: {
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: moderateScale(8),
  },
  emptyStateText: {
    color: "#64748B",
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    justifyContent: "center",
    width: '100%',
    flexWrap: 'wrap',
  },
  responsiveTinyBox: {
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: moderateScale(2),
  },
  responsiveBox: {
    borderWidth: 1,
    borderColor: "#334155",
  },
  filledDayBox: {
    backgroundColor: "#38BDF8",
    borderColor: "#38BDF8",
  },
  filledMonthBox: {
    backgroundColor: "#8B5CF6",
    borderColor: "#8B5CF6",
  },
  filledYearBox: {
    backgroundColor: "#22C55E",
    borderColor: "#22C55E",
  },
  weekDaysCard: {
    backgroundColor: "#1E293B",
  },
  weekDaysTitle: {
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: moderateScale(12),
  },
  weekDaysGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#0F172A",
  },
  weekDayItem: {
    alignItems: "center",
  },
  weekDayText: {
    color: "#94A3B8",
    fontWeight: "600",
  },
});

export default LifeGridScreen;