import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useAppData } from "@/context/AppDataContext";
import { CreateProposalModal } from "@/components/CreateProposalModal";
import QuoteBuilderModal from "@/components/QuoteBuilderModal";
import { ProjectCreationFlow } from "@/components/ProjectCreationFlow";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function NewProjectActionSheet({ visible, onClose }: Props) {
  const colors = useColors();
  const { user } = useAuth();
  const { getUserProjects } = useAppData();
  const [showCreateProposal, setShowCreateProposal] = useState(false);
  const [showQuoteBuilder, setShowQuoteBuilder] = useState(false);
  const [showProjectFlow, setShowProjectFlow] = useState(false);

  const projects = user ? getUserProjects(user.id, user.role) : [];
  const firstProject = projects[0];

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <Pressable style={sh.overlay} onPress={onClose}>
          <View style={[sh.sheet, { backgroundColor: colors.navBackground }]}>
            <View style={sh.handle} />

            {/* New Project */}
            <Pressable
              style={[sh.btn, { borderBottomColor: colors.border }]}
              onPress={() => { onClose(); setShowProjectFlow(true); }}
            >
              <Ionicons name="business-outline" size={22} color="#f97316" />
              <View style={sh.btnTextCol}>
                <Text style={[sh.btnTitle, { color: colors.foreground }]}>New Project</Text>
                <Text style={[sh.btnSub, { color: colors.mutedForeground }]}>
                  Create a project and invite your client
                </Text>
              </View>
            </Pressable>

            {/* AI Proposal */}
            <Pressable
              style={[sh.btn, { borderBottomColor: colors.border }]}
              onPress={() => { onClose(); setShowCreateProposal(true); }}
            >
              <Ionicons name="document-text-outline" size={22} color="#0ea5e9" />
              <View style={sh.btnTextCol}>
                <Text style={[sh.btnTitle, { color: colors.foreground }]}>New Proposal</Text>
                <Text style={[sh.btnSub, { color: colors.mutedForeground }]}>
                  AI-powered quote generation
                </Text>
              </View>
            </Pressable>

            {/* Itemized Quote */}
            <Pressable
              style={[sh.btn, { borderBottomColor: colors.border }]}
              onPress={() => { onClose(); setShowQuoteBuilder(true); }}
            >
              <Ionicons name="receipt-outline" size={22} color="#22c55e" />
              <View style={sh.btnTextCol}>
                <Text style={[sh.btnTitle, { color: colors.foreground }]}>New Quote</Text>
                <Text style={[sh.btnSub, { color: colors.mutedForeground }]}>
                  Build itemized quote for client approval
                </Text>
              </View>
            </Pressable>

            {/* Cancel */}
            <Pressable style={[sh.cancel, { borderTopColor: colors.border }]} onPress={onClose}>
              <Text style={[sh.cancelText, { color: colors.mutedForeground }]}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Child modals */}
      <ProjectCreationFlow
        visible={showProjectFlow}
        onClose={() => setShowProjectFlow(false)}
      />
      <CreateProposalModal
        visible={showCreateProposal}
        onClose={() => setShowCreateProposal(false)}
      />
      <QuoteBuilderModal
        visible={showQuoteBuilder}
        onClose={() => setShowQuoteBuilder(false)}
        projectId={firstProject?.id ?? "proj-1"}
        projectAddress={firstProject?.address}
      />
    </>
  );
}

const sh = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    paddingTop: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#475569",
    alignSelf: "center",
    marginBottom: 16,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  btnTextCol: { flex: 1 },
  btnTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  btnSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  cancel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 18,
    alignItems: "center",
    marginTop: 4,
  },
  cancelText: { fontSize: 16, fontFamily: "Inter_500Medium" },
});
