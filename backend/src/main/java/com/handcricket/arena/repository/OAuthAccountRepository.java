package com.handcricket.arena.repository;

import com.handcricket.arena.entity.OAuthAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OAuthAccountRepository extends JpaRepository<OAuthAccount, Long> {
    Optional<OAuthAccount> findByProviderAndProviderSubject(String provider, String providerSubject);
    List<OAuthAccount> findByUserId(Long userId);
    Optional<OAuthAccount> findByUserIdAndProvider(Long userId, String provider);
    long countByUserId(Long userId);
}
