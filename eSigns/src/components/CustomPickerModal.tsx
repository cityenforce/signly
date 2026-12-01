import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  TextInput,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { ThemeColors } from '../constants/theme';

interface CustomPickerModalProps {
  visible: boolean;
  title: string;
  options: string[];
  selectedValue: string;
  theme: ThemeColors;
  onSelect: (val: string) => void;
  onClose: () => void;
}

export const CustomPickerModal: React.FC<CustomPickerModalProps> = ({
  visible,
  title,
  options,
  selectedValue,
  theme,
  onSelect,
  onClose,
}) => {
  const [filterText, setFilterText] = useState('');

  const filteredOptions = options.filter(opt =>
    opt.toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay}>
        <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.line }]}>
          <View style={[styles.header, { borderBottomColor: theme.line }]}>
            <Text style={[styles.headerTitle, { color: theme.ink }]}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={[styles.closeText, { color: theme.mute }]}>✕</Text>
            </TouchableOpacity>
          </View>

          {options.length > 6 && (
            <TextInput
              placeholder="Search options..."
              placeholderTextColor={theme.mute}
              value={filterText}
              onChangeText={setFilterText}
              style={[
                styles.searchBar,
                {
                  backgroundColor: theme.bg,
                  color: theme.ink,
                  borderColor: theme.line,
                },
              ]}
            />
          )}

          <FlatList
            data={filteredOptions}
            keyExtractor={item => item}
            renderItem={({ item }) => {
              const isSelected = item === selectedValue;
              return (
                <TouchableOpacity
                  style={[
                    styles.optionItem,
                    { borderBottomColor: theme.line },
                    isSelected ? { backgroundColor: theme.bg } : styles.transparentBg,
                  ]}
                  onPress={() => {
                    onSelect(item);
                    setFilterText('');
                    onClose();
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      isSelected
                        ? [styles.selectedOptionText, { color: theme.clayDark }]
                        : [styles.unselectedOptionText, { color: theme.ink }],
                    ]}
                  >
                    {item}
                  </Text>
                  {isSelected && <Text style={[styles.checkMark, { color: theme.clay }]}>✓</Text>}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={{ color: theme.mute }}>No matching options</Text>
              </View>
            }
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    maxHeight: '75%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'Georgia',
  },
  closeBtn: {
    padding: 6,
  },
  closeText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  searchBar: {
    margin: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 15,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionText: {
    fontSize: 16,
  },
  selectedOptionText: {
    fontWeight: '700',
  },
  unselectedOptionText: {
    fontWeight: '400',
  },
  transparentBg: {
    backgroundColor: 'transparent',
  },
  checkMark: {
    fontWeight: 'bold',
  },
  empty: {
    padding: 24,
    alignItems: 'center',
  },
});
